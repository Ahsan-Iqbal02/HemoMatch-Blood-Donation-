// Tests for the server fixes from the Phase 3 review.
const path = require('path');
const { MongoMemoryServer } = require('mongodb-memory-server');

const SERVER_DIR = path.resolve(__dirname, '..');
const DAY = 864e5;
const iso = (d) => new Date(d).toISOString().slice(0, 10);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const mongo = await MongoMemoryServer.create();
  Object.assign(process.env, { MONGO_URI: mongo.getUri('hmfix'), JWT_SECRET: 'test' });
  delete process.env.SMTP_HOST;
  const app = require(path.join(SERVER_DIR, 'src/app'));
  await require(path.join(SERVER_DIR, 'src/config/db'))(process.env.MONGO_URI);
  const User = require(path.join(SERVER_DIR, 'src/models/User'));
  const DonorProfile = require(path.join(SERVER_DIR, 'src/models/DonorProfile'));
  const { outbox } = require(path.join(SERVER_DIR, 'src/services/email'));
  const { sendEligibilityReminders } = require(path.join(SERVER_DIR, 'src/services/notifications'));
  const srv = app.listen(5059);
  const base = 'http://localhost:5059/api';

  let failures = 0;
  const check = (label, ok, extra = '') => { if (!ok) failures++; console.log(`${ok ? 'PASS' : 'FAIL'} ${label}${extra ? ' — ' + extra : ''}`); };
  async function call(method, url, body, token) {
    const res = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
    return { status: res.status, body: await res.json() };
  }
  let n = 0;
  const donor = async (bloodGroup, location, extra = {}) => {
    n += 1;
    const r = await call('POST', '/auth/register', { role: 'donor', name: `Donor${n} Test`, email: `d${n}@t.com`, phone: '03001234567', password: 'password123',
      city: 'Lahore', bloodGroup, dateOfBirth: '1995-05-10', weight: 70, location, shareEmail: true, sharePhone: true, ...extra });
    if (r.status !== 201) throw new Error(r.body.message);
    return r.body;
  };
  const sara = (await call('POST', '/auth/register', { role: 'requester', name: 'Sara Ahmed', email: 'sara@t.com', phone: '03221234567', password: 'password123', city: 'Lahore' })).body;
  const post = (bloodGroup, pin, token = sara.token) => call('POST', '/requests', { patientName: 'Fatima Bibi', bloodGroup, units: 1, hospitalName: 'Mayo Hospital',
    hospitalLocation: pin, urgency: 'urgent', neededBy: iso(Date.now() + DAY), notes: '' }, token);

  // ===== Privacy: requesters only ever learn a donor's ~1 km area =====
  // Two AB- donors with DIFFERENT exact homes inside the SAME 0.01° grid cell (31.53, 74.36)
  const a = await donor('AB-', { lat: 31.5281, lng: 74.3562 });
  const b = await donor('AB-', { lat: 31.5319, lng: 74.3638 });
  const pins = [
    { lat: 31.520, lng: 74.350 }, { lat: 31.526, lng: 74.361 }, { lat: 31.531, lng: 74.352 },
    { lat: 31.535, lng: 74.366 }, { lat: 31.524, lng: 74.371 },
  ];
  let identical = true;
  for (const pin of pins) {
    const posted = await post('AB+', pin);
    const donors = (await call('GET', `/requests/${posted.body.request._id}`, null, sara.token)).body.donors;
    const [da, db] = [donors.find((d) => d.firstName === 'Donor1'), donors.find((d) => d.firstName === 'Donor2')];
    if (!da || !db || da.approxKm !== db.approxKm) identical = false;
  }
  check('two donors in the same ~1 km area look identical from every pin', identical);
  const stored = await DonorProfile.findOne({ user: a.user._id });
  check('areaLocation = exact point rounded to 2 decimals', JSON.stringify(stored.areaLocation.coordinates) === '[74.36,31.53]', JSON.stringify(stored.areaLocation.coordinates));
  const own = (await call('GET', '/donor/profile', null, a.token)).body.profile;
  check('areaLocation is not sent to the frontend', own.areaLocation === undefined && own.location.coordinates[1] === 31.5281);

  // Editing the location moves the area too
  await call('PUT', '/donor/profile', { name: 'Donor1 Test', phone: '03001234567', city: 'Lahore', weight: 70, location: { lat: 31.6012, lng: 74.4049 }, shareEmail: true, sharePhone: true }, a.token);
  const moved = await DonorProfile.findOne({ user: a.user._id });
  check('area follows a location change', JSON.stringify(moved.areaLocation.coordinates) === '[74.4,31.6]', JSON.stringify(moved.areaLocation.coordinates));

  // Backfill for old profiles without an area
  await DonorProfile.collection.updateOne({ _id: moved._id }, { $unset: { areaLocation: '' } });
  await DonorProfile.backfillAreaLocations();
  const backfilled = await DonorProfile.findById(moved._id);
  check('backfill gives old profiles their area', JSON.stringify(backfilled.areaLocation?.coordinates) === '[74.4,31.6]', JSON.stringify(backfilled.areaLocation?.coordinates));

  // ===== The 50-donor cap counts only real (non-suspended) donors =====
  const HOSP = { lat: 31.40, lng: 74.20 };
  const near = (km) => ({ lat: HOSP.lat + km / 111.2, lng: HOSP.lng });
  // 52 suspended donors created straight in the database (the sign-up limit is 20 per hour)
  for (let i = 0; i < 52; i++) {
    const loc = near(0.2 + (i % 5) * 0.1);
    const user = await User.create({ name: `Suspended${i} X`, email: `s${i}@t.com`, phone: '03001234567', passwordHash: 'x', role: 'donor', isSuspended: true });
    await DonorProfile.create({ user: user._id, bloodGroup: 'O-', dateOfBirth: new Date('1995-05-10'), weight: 70,
      location: { type: 'Point', coordinates: [loc.lng, loc.lat] }, shareEmail: true, sharePhone: true });
  }
  const good = await donor('O-', near(3));
  const capped = await post('O-', HOSP);
  check('52 suspended donors nearer + 1 real donor at 3 km -> the real one matches', capped.body.matchedCount === 1, String(capped.body.matchedCount));

  // ===== Two renewals at once email a new donor only once =====
  const fresh = (await post('O-', HOSP)).body.request;
  const newcomer = await donor('O-', near(1)); // becomes a match after posting
  const beforeCount = outbox.filter((e) => e.to === `d${n}@t.com`).length;
  const [r1, r2] = await Promise.all([
    call('PATCH', `/requests/${fresh._id}/renew`, null, sara.token),
    call('PATCH', `/requests/${fresh._id}/renew`, null, sara.token),
  ]);
  await wait(400);
  const emailsToNewcomer = outbox.filter((e) => e.to === `d${n}@t.com`).length - beforeCount;
  check('two simultaneous renewals -> one email to the new donor', emailsToNewcomer === 1 && r1.body.newlyNotified + r2.body.newlyNotified === 1,
    `emails=${emailsToNewcomer}, newlyNotified=${r1.body.newlyNotified}+${r2.body.newlyNotified}`);

  // ===== Suspended requesters' requests are hidden from donors =====
  const omar = (await call('POST', '/auth/register', { role: 'requester', name: 'Omar Ali', email: 'omar@t.com', phone: '03331234567', password: 'password123', city: 'Lahore' })).body;
  const omarsRequest = (await post('O-', HOSP, omar.token)).body.request;
  const seesBefore = (await call('GET', '/donor/matches', null, good.token)).body.requests.some((r) => r._id === omarsRequest._id);
  await User.updateOne({ email: 'omar@t.com' }, { isSuspended: true });
  const seesAfter = (await call('GET', '/donor/matches', null, good.token)).body.requests.some((r) => r._id === omarsRequest._id);
  check('donors stop seeing a request once its requester is suspended', seesBefore && !seesAfter);

  // ===== Reminders only for donors who are still switched off =====
  await DonorProfile.updateOne({ user: newcomer.user._id }, { nextEligibleDate: new Date(iso(Date.now() - DAY)), isAvailable: true, eligibleReminderSentFor: null });
  check('no "switch it back on" reminder for a donor who is already on', (await sendEligibilityReminders()) === 0);
  await DonorProfile.updateOne({ user: newcomer.user._id }, { isAvailable: false });
  check('…but there is one once they are off', (await sendEligibilityReminders()) === 1);

  console.log(failures ? `\n${failures} FAILURE(S)` : '\nALL PASSED');
  srv.close();
  await require(path.join(SERVER_DIR, 'node_modules/mongoose')).disconnect();
  await mongo.stop();
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
