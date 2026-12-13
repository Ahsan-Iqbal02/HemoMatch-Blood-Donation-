// Phase 2 API test: in-memory Mongo + real server code.
const path = require('path');
const { MongoMemoryServer } = require('mongodb-memory-server');

const SERVER_DIR = path.resolve(__dirname, '..');
const DAY = 864e5;
const iso = (d) => new Date(d).toISOString().slice(0, 10);

(async () => {
  const mongo = await MongoMemoryServer.create();
  Object.assign(process.env, { MONGO_URI: mongo.getUri('hemomatch'), JWT_SECRET: 'test' });
  const app = require(path.join(SERVER_DIR, 'src/app'));
  await require(path.join(SERVER_DIR, 'src/config/db'))(process.env.MONGO_URI);
  const BloodRequest = require(path.join(SERVER_DIR, 'src/models/BloodRequest'));
  const Settings = require(path.join(SERVER_DIR, 'src/models/Settings'));
  const DonorProfile = require(path.join(SERVER_DIR, 'src/models/DonorProfile'));
  const srv = app.listen(5056);
  const base = 'http://localhost:5056/api';

  let failures = 0;
  const check = (label, ok, extra = '') => { if (!ok) failures++; console.log(`${ok ? 'PASS' : 'FAIL'} ${label}${extra ? ' — ' + extra : ''}`); };
  async function call(method, url, body, token) {
    const res = await fetch(base + url, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: body && JSON.stringify(body),
    });
    return { status: res.status, body: await res.json() };
  }
  const expect = async (label, method, url, body, token, status) => {
    const r = await call(method, url, body, token);
    check(`${label} -> ${status}`, r.status === status, `got ${r.status} ${r.body.message || ''}`);
    return r.body;
  };

  const donor = (email, extra = {}) => ({
    role: 'donor', name: 'Ali Khan', email, phone: '03001234567', password: 'password123', city: 'Lahore',
    bloodGroup: 'O-', dateOfBirth: '1995-05-10', weight: 70, location: { lat: 31.52, lng: 74.35 },
    shareEmail: true, sharePhone: true, ...extra,
  });

  // ---------- Settings: one document even when first called in parallel ----------
  await Promise.all(Array.from({ length: 6 }, () => Settings.getSettings()));
  await Promise.all(Array.from({ length: 4 }, () => call('GET', '/health')));
  check('parallel first getSettings -> exactly 1 settings doc', (await Settings.countDocuments()) === 1);
  const { today } = require(path.join(SERVER_DIR, 'src/utils/dates'));
  check('today() is the Pakistan calendar date',
    iso(today()) === new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' }), iso(today()));

  // ---------- Donors ----------
  const a = await expect('register donor A (never donated)', 'POST', '/auth/register', donor('a@test.com'), null, 201);
  const b = await expect('register donor B (donated 30 days ago)', 'POST', '/auth/register',
    donor('b@test.com', { lastDonationDate: iso(Date.now() - 30 * DAY) }), null, 201);
  await expect('register donor C with shareEmail "false" string', 'POST', '/auth/register',
    donor('c@test.com', { shareEmail: 'false' }), null, 201);
  const cProfile = await DonorProfile.findOne({}).sort({ _id: -1 });
  check('string "false" stored as false (toBoolean fix)', cProfile.shareEmail === false);

  let p = await expect('A gets profile', 'GET', '/donor/profile', null, a.token, 200);
  check('A available, gap 180, no donations', p.profile.isAvailable && p.donationGapDays === 180 && p.donations.length === 0);

  p = await expect('B gets profile', 'GET', '/donor/profile', null, b.token, 200);
  check('B locked after recent donation', !p.profile.isAvailable && !p.eligibility.eligibleByDate && p.eligibility.daysLeft === 150,
    JSON.stringify(p.eligibility));
  const early = await call('PATCH', '/donor/availability', { isAvailable: true }, b.token);
  check('B switching ON early is rejected (409)', early.status === 409, early.body.message);
  check('rejection message has date + days left', /You can donate again on .+ \(150 days left\)\./.test(early.body.message), early.body.message);
  await expect('B can switch OFF any time', 'PATCH', '/donor/availability', { isAvailable: false }, b.token, 200);
  await expect('availability must be boolean', 'PATCH', '/donor/availability', { isAvailable: 'maybe' }, a.token, 400);

  p = await expect('A switches OFF', 'PATCH', '/donor/availability', { isAvailable: false }, a.token, 200);
  check('A is off', p.profile.isAvailable === false && p.eligibility.visibleInMatching === false);
  p = await expect('A switches back ON', 'PATCH', '/donor/availability', { isAvailable: true }, a.token, 200);
  check('A visible in matching', p.eligibility.visibleInMatching === true);

  // Log a donation today -> locks A
  p = await expect('A logs a donation today', 'POST', '/donor/donations', { date: iso(Date.now()), hospitalName: 'Jinnah Hospital' }, a.token, 201);
  check('donation locks A (rule 1)', p.profile.isAvailable === false && p.eligibility.eligibleByDate === false && p.eligibility.daysLeft >= 179,
    JSON.stringify(p.eligibility));
  await expect('A cannot switch ON while locked', 'PATCH', '/donor/availability', { isAvailable: true }, a.token, 409);
  const lastBefore = p.profile.lastDonationDate;
  p = await expect('A logs an OLDER donation', 'POST', '/donor/donations', { date: iso(Date.now() - 400 * DAY), hospitalName: 'Mayo Hospital' }, a.token, 201);
  check('older donation does not move lastDonationDate back', p.profile.lastDonationDate === lastBefore);
  await expect('future donation date rejected', 'POST', '/donor/donations', { date: iso(Date.now() + 2 * DAY), hospitalName: 'X' }, a.token, 400);
  await expect('donation without hospital rejected', 'POST', '/donor/donations', { date: iso(Date.now()) }, a.token, 400);
  p = await expect('A profile lists donations', 'GET', '/donor/profile', null, a.token, 200);
  check('donations newest first', p.donations.length === 2 && p.donations[0].hospitalName === 'Jinnah Hospital');

  // Settings gap is used for new donations
  await Settings.updateOne({}, { donationGapDays: 90 });
  const d = await expect('register donor D', 'POST', '/auth/register', donor('d@test.com'), null, 201);
  p = await expect('D logs donation with gap 90', 'POST', '/donor/donations', { date: iso(Date.now()), hospitalName: 'Services Hospital' }, d.token, 201);
  check('admin gap setting (90 days) is used', p.eligibility.daysLeft >= 89 && p.eligibility.daysLeft <= 90, String(p.eligibility.daysLeft));
  await Settings.updateOne({}, { donationGapDays: 180 });

  // Profile update
  const update = { name: 'Ali Raza', phone: '03111111111', city: 'DHA, Lahore', weight: 72.5, location: { lat: 31.47, lng: 74.41 }, shareEmail: false, sharePhone: true };
  p = await expect('A updates profile', 'PUT', '/donor/profile', update, a.token, 200);
  check('profile + user updated', p.user.name === 'Ali Raza' && p.user.city === 'DHA, Lahore' && p.profile.weight === 72.5 &&
    p.profile.location.coordinates[0] === 74.41 && p.profile.shareEmail === false);
  await expect('weight under 50 rejected', 'PUT', '/donor/profile', { ...update, weight: 40 }, a.token, 400);
  await expect('no contact shared rejected', 'PUT', '/donor/profile', { ...update, sharePhone: false }, a.token, 400);
  await expect('missing location rejected', 'PUT', '/donor/profile', { ...update, location: undefined }, a.token, 400);
  const me = await expect('me reflects new name', 'GET', '/auth/me', null, a.token, 200);
  check('name changed in /me', me.user.name === 'Ali Raza');

  // ---------- Review fixes: arrays, half-saves, age, races ----------
  await expect('empty-list map pin rejected (register)', 'POST', '/auth/register',
    donor('arr@test.com', { location: { lat: [], lng: [] } }), null, 400);
  await expect('shareEmail [] rejected on profile', 'PUT', '/donor/profile', { ...update, name: 'Should Not Save', shareEmail: [] }, a.token, 400);
  const me2 = await call('GET', '/auth/me', null, a.token);
  check('rejected profile update saved nothing', me2.body.user.name === 'Ali Raza', me2.body.user.name);
  await expect('donation before turning 18 rejected', 'POST', '/donor/donations', { date: '2010-01-01', hospitalName: 'X' }, a.token, 400);
  await expect('register: last donation before turning 18 rejected', 'POST', '/auth/register',
    donor('young@test.com', { lastDonationDate: '2012-06-01' }), null, 400);

  // Race 1: "log a donation" and "switch ON" at the same moment must never leave the donor ON while locked.
  const e = await expect('register donor E (race tests)', 'POST', '/auth/register', donor('e@test.com'), null, 201);
  const Donation = require(path.join(SERVER_DIR, 'src/models/Donation'));
  let raceViolations = 0; let versionConflicts = 0;
  for (let run = 0; run < 15; run++) {
    await DonorProfile.updateOne({ user: e.user._id }, { isAvailable: false, lastDonationDate: null, nextEligibleDate: null });
    const [d1, a1] = await Promise.all([
      call('POST', '/donor/donations', { date: iso(Date.now()), hospitalName: 'Race Hospital' }, e.token),
      call('PATCH', '/donor/availability', { isAvailable: true }, e.token),
    ]);
    if (d1.status === 409 || a1.status === 409) versionConflicts++;
    const prof = await DonorProfile.findOne({ user: e.user._id });
    const locked = prof.nextEligibleDate && prof.nextEligibleDate > new Date();
    if (prof.isAvailable && locked) raceViolations++;
  }
  check('race: never available while locked (15 runs)', raceViolations === 0, `violations=${raceViolations}, 409s=${versionConflicts}`);

  // Race 2: two donations at once -> profile always reflects the latest RECORDED donation.
  let lagViolations = 0;
  for (let run = 0; run < 15; run++) {
    await DonorProfile.updateOne({ user: e.user._id }, { isAvailable: false, lastDonationDate: null, nextEligibleDate: null });
    await Donation.deleteMany({ donor: e.user._id });
    await Promise.all([
      call('POST', '/donor/donations', { date: iso(Date.now()), hospitalName: 'Today' }, e.token),
      call('POST', '/donor/donations', { date: iso(Date.now() - 60 * DAY), hospitalName: 'Older' }, e.token),
    ]);
    const prof = await DonorProfile.findOne({ user: e.user._id });
    const latest = await Donation.findOne({ donor: e.user._id }).sort({ date: -1 });
    if (latest && String(prof.lastDonationDate) !== String(latest.date)) lagViolations++;
  }
  check('race: lastDonationDate = latest recorded donation (15 runs)', lagViolations === 0, `violations=${lagViolations}`);

  // Login limiter is per visitor IP behind the proxy (trust proxy)
  let blocked = 0;
  for (let i = 0; i < 11; i++) {
    const r = await fetch(base + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '1.1.1.1' }, body: JSON.stringify({ email: 'x@test.com', password: 'wrongpass1' }) });
    if (r.status === 429) blocked++;
  }
  const other = await fetch(base + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '2.2.2.2' }, body: JSON.stringify({ email: 'x@test.com', password: 'wrongpass1' }) });
  check('login limiter blocks the spamming visitor', blocked === 1, `blocked=${blocked}`);
  check('...but not a different visitor', other.status === 401, String(other.status));

  // ---------- Requests ----------
  const r1 = await expect('register requester 1', 'POST', '/auth/register',
    { role: 'requester', name: 'Sara', email: 'sara@test.com', phone: '03221234567', password: 'password123', city: 'Lahore' }, null, 201);
  const r2 = await expect('register requester 2', 'POST', '/auth/register',
    { role: 'requester', name: 'Omar', email: 'omar@test.com', phone: '03331234567', password: 'password123', city: 'Lahore' }, null, 201);
  await expect('requester cannot open donor profile', 'GET', '/donor/profile', null, r1.token, 403);

  const s = await expect('settings readable when logged in', 'GET', '/settings', null, r1.token, 200);
  check('settings defaults', s.requestExpiryHours === 48 && s.matchRadiusKm === 10 && s.donationGapDays === 180, JSON.stringify(s));
  await expect('settings need login', 'GET', '/settings', null, null, 401);

  const good = { patientName: 'Fatima', bloodGroup: 'B+', units: 2, hospitalName: 'Shaukat Khanum', hospitalLocation: { lat: 31.45, lng: 74.27 },
    urgency: 'critical', neededBy: iso(Date.now() + DAY), notes: 'Surgery tomorrow morning' };
  const t0 = Date.now();
  const created = await expect('requester posts request', 'POST', '/requests', good, r1.token, 201);
  const req1 = created.request;
  const hoursLeft = (new Date(req1.expiresAt) - t0) / 36e5;
  check('request open, expires in ~48h', req1.status === 'open' && hoursLeft > 47.9 && hoursLeft < 48.1, hoursLeft.toFixed(2));
  check('hospital GeoJSON is [lng, lat]', req1.hospitalLocation.coordinates[0] === 74.27 && req1.hospitalLocation.coordinates[1] === 31.45);
  check('units stored as number', req1.units === 2);
  await expect('neededBy today allowed', 'POST', '/requests', { ...good, neededBy: iso(Date.now()), notes: '' }, r1.token, 201);

  await expect('donor cannot post request', 'POST', '/requests', good, a.token, 403);
  await expect('units 0 rejected', 'POST', '/requests', { ...good, units: 0 }, r2.token, 400);
  await expect('units 11 rejected', 'POST', '/requests', { ...good, units: 11 }, r2.token, 400);
  await expect('bad blood group rejected', 'POST', '/requests', { ...good, bloodGroup: 'C+' }, r2.token, 400);
  await expect('bad urgency rejected', 'POST', '/requests', { ...good, urgency: 'asap' }, r2.token, 400);
  await expect('neededBy in the past rejected', 'POST', '/requests', { ...good, neededBy: iso(Date.now() - 3 * DAY) }, r2.token, 400);
  await expect('neededBy > 90 days rejected', 'POST', '/requests', { ...good, neededBy: iso(Date.now() + 100 * DAY) }, r2.token, 400);
  await expect('missing hospital pin rejected', 'POST', '/requests', { ...good, hospitalLocation: undefined }, r2.token, 400);
  await expect('notes > 500 chars rejected', 'POST', '/requests', { ...good, notes: 'x'.repeat(501) }, r2.token, 400);
  await expect('empty-list hospital pin rejected', 'POST', '/requests', { ...good, hospitalLocation: { lat: [], lng: [] } }, r2.token, 400);
  await expect('units as a list rejected', 'POST', '/requests', { ...good, units: [2] }, r2.token, 400);

  let dash = await expect('requester dashboard', 'GET', '/requester/dashboard', null, r1.token, 200);
  check('dashboard lists own requests newest first', dash.requests.length === 2 && dash.requests[1]._id === req1._id && dash.requestExpiryHours === 48);
  dash = await expect('other requester dashboard', 'GET', '/requester/dashboard', null, r2.token, 200);
  check("requester 2 doesn't see requester 1's requests", dash.requests.length === 0);

  // Expiry + renew
  await BloodRequest.updateOne({ _id: req1._id }, { expiresAt: new Date(Date.now() - 1000) });
  dash = await expect('dashboard after time is up', 'GET', '/requester/dashboard', null, r1.token, 200);
  check('request shows as expired', dash.requests.find((r) => r._id === req1._id).status === 'expired');
  const renewed = await expect('renew expired request', 'PATCH', `/requests/${req1._id}/renew`, null, r1.token, 200);
  check('renewed request is open for ~48h again', renewed.request.status === 'open' && new Date(renewed.request.expiresAt) > Date.now() + 47.9 * 36e5);
  await expect("can't renew someone else's request", 'PATCH', `/requests/${req1._id}/renew`, null, r2.token, 404);
  await expect('invalid id rejected', 'PATCH', '/requests/not-an-id/renew', null, r1.token, 400);
  await BloodRequest.updateOne({ _id: req1._id }, { status: 'fulfilled' });
  await expect("can't renew a fulfilled request", 'PATCH', `/requests/${req1._id}/renew`, null, r1.token, 409);

  // Rate limit: 10 SUCCESSFUL posts per hour per ACCOUNT. r2's rejected posts above don't count.
  let hit429At = null;
  for (let i = 0; i < 12 && hit429At === null; i++) {
    const r = await call('POST', '/requests', good, r2.token);
    if (r.status === 429) hit429At = i;
  }
  check('rejected posts are not counted: 429 only on the 11th successful post', hit429At === 10, `429 at post #${hit429At + 1}`);
  await expect('a different requester can still post', 'POST', '/requests', good, r1.token, 201);

  console.log(failures ? `\n${failures} FAILURE(S)` : '\nALL PASSED');
  srv.close();
  await require(path.join(SERVER_DIR, 'node_modules/mongoose')).disconnect();
  await mongo.stop();
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
