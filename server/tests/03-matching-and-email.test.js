// Phase 3 API test: matching engine, privacy, emails, reminders. In-memory Mongo + real server code.
const path = require('path');
const { MongoMemoryServer } = require('mongodb-memory-server');

const SERVER_DIR = path.resolve(__dirname, '..');
const DAY = 864e5;
const iso = (d) => new Date(d).toISOString().slice(0, 10);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const HOSPITAL = { lat: 31.5204, lng: 74.3587 }; // central Lahore
const north = (km) => ({ lat: HOSPITAL.lat + km / 111.2, lng: HOSPITAL.lng }); // ~111.2 km per degree of latitude

(async () => {
  const mongo = await MongoMemoryServer.create();
  Object.assign(process.env, { MONGO_URI: mongo.getUri('hm3'), JWT_SECRET: 'test' });
  delete process.env.SMTP_HOST; // use the console/outbox mode
  const app = require(path.join(SERVER_DIR, 'src/app'));
  await require(path.join(SERVER_DIR, 'src/config/db'))(process.env.MONGO_URI);
  const User = require(path.join(SERVER_DIR, 'src/models/User'));
  const DonorProfile = require(path.join(SERVER_DIR, 'src/models/DonorProfile'));
  const BloodRequest = require(path.join(SERVER_DIR, 'src/models/BloodRequest'));
  const Settings = require(path.join(SERVER_DIR, 'src/models/Settings'));
  const { outbox } = require(path.join(SERVER_DIR, 'src/services/email'));
  const { sendEligibilityReminders } = require(path.join(SERVER_DIR, 'src/services/notifications'));
  const srv = app.listen(5057);
  const base = 'http://localhost:5057/api';

  let failures = 0;
  const check = (label, ok, extra = '') => { if (!ok) failures++; console.log(`${ok ? 'PASS' : 'FAIL'} ${label}${extra ? ' — ' + extra : ''}`); };
  async function call(method, url, body, token) {
    const res = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
    return { status: res.status, body: await res.json() };
  }
  const donor = async (key, bloodGroup, location, extra = {}) => {
    const r = await call('POST', '/auth/register', { role: 'donor', name: `${key} Khan`, email: `${key}@t.com`, phone: '03001234567', password: 'password123',
      city: 'Lahore', bloodGroup, dateOfBirth: '1995-05-10', weight: 70, location, shareEmail: true, sharePhone: true, ...extra });
    if (r.status !== 201) throw new Error(`register ${key}: ${r.status} ${r.body.message}`);
    return r.body;
  };

  // ---- Donors around the hospital ----
  const d1 = await donor('Aamir', 'O-', north(1.1));    // compatible, 1.1 km
  const d2 = await donor('Bilal', 'A+', north(3.3));    // compatible, 3.3 km
  const d3 = await donor('Chand', 'B+', north(2.0));    // NOT compatible with A+
  const d4 = await donor('Danish', 'O+', north(25));    // compatible but 25 km away
  const d5 = await donor('Ehsan', 'A-', north(0.5));    // compatible, but switched OFF below
  const d6 = await donor('Faraz', 'O+', north(5), { lastDonationDate: iso(Date.now() - 30 * DAY) }); // in waiting period
  const d7 = await donor('Ghani', 'AB+', north(0.8));   // AB+ can only give to AB+
  const d8 = await donor('Hamza', 'O-', north(2.2));    // compatible, but SUSPENDED below
  const d9 = await donor('Irfan', 'O-', north(4), { lastDonationDate: iso(Date.now() - 400 * DAY) }); // old donation: eligible
  await call('PATCH', '/donor/availability', { isAvailable: false }, d5.token);
  await User.updateOne({ email: 'hamza@t.com' }, { isSuspended: true });

  const req = (await call('POST', '/auth/register', { role: 'requester', name: 'Sara Ahmed', email: 'sara@t.com', phone: '03221234567', password: 'password123', city: 'Lahore' })).body;
  const other = (await call('POST', '/auth/register', { role: 'requester', name: 'Omar', email: 'omar@t.com', phone: '03331234567', password: 'password123', city: 'Lahore' })).body;
  const requestBody = (bloodGroup, notes = '') => ({ patientName: 'Fatima Bibi', bloodGroup, units: 2, hospitalName: 'Mayo <Hospital>', hospitalLocation: HOSPITAL,
    urgency: 'critical', neededBy: iso(Date.now() + DAY), notes });

  // ---- Posting an A+ request ----
  const before = outbox.length;
  const posted = await call('POST', '/requests', requestBody('A+', '<b>Ward 4</b>'), req.token);
  check('post A+ request -> 201', posted.status === 201, posted.body.message);
  // Expected: Aamir (O-, 1.1 km), Irfan (O-, 4 km), Bilal (A+, 3.3 km) -> 3 donors
  check('matchedCount = 3 (compatible + eligible + within 10 km)', posted.body.matchedCount === 3, String(posted.body.matchedCount));
  check('response hides notifiedDonors, shows notifiedCount = 3', posted.body.request.notifiedDonors === undefined && posted.body.request.notifiedCount === 3, String(posted.body.request.notifiedCount));
  await wait(300); // emails go out in the background
  const sent = outbox.slice(before);
  const sentTo = sent.map((e) => e.to).sort();
  check('emailed exactly the 3 matches', JSON.stringify(sentTo) === JSON.stringify(['aamir@t.com', 'bilal@t.com', 'irfan@t.com']), sentTo.join(','));
  const aamirEmail = sent.find((e) => e.to === 'aamir@t.com');
  check('email subject has urgency, group, distance', aamirEmail && /^Critical: A\+ blood needed 1\.1 km from you$/.test(aamirEmail.subject), aamirEmail && aamirEmail.subject);
  const id = posted.body.request._id;

  // ---- Request detail (requester view) ----
  const detail = await call('GET', `/requests/${id}`, null, req.token);
  check('GET own request -> 200', detail.status === 200);
  const m = detail.body.donors;
  check('matches nearest first: Aamir, Bilal, Irfan', m.map((x) => x.firstName).join(',') === 'Aamir,Bilal,Irfan', m.map((x) => x.firstName).join(','));
  check('requester sees no contact details before anyone accepts', m.every((x) => x.contact === null && x.status === 'pending') && !JSON.stringify(m).includes('@t.com'));
  check('approximate distances in whole km', m.map((x) => x.approxKm).join(',') === '1,3,4', m.map((x) => x.approxKm).join(','));
  check('notifiedCount = 3 on detail', detail.body.request.notifiedCount === 3 && detail.body.radiusKm === 10);
  check("another requester can't see it (404)", (await call('GET', `/requests/${id}`, null, other.token)).status === 404);
  check('a donor cannot use the requester endpoint (403)', (await call('GET', `/requests/${id}`, null, d1.token)).status === 403);
  const dash = await call('GET', '/requester/dashboard', null, req.token);
  check('dashboard: notifiedCount, no donor ids', dash.body.requests[0].notifiedCount === 3 && !('notifiedDonors' in dash.body.requests[0]));

  // ---- Donor views ----
  const m1 = await call('GET', '/donor/matches', null, d1.token);
  check('Aamir sees the request', m1.body.eligible && m1.body.requests.length === 1 && m1.body.requests[0]._id === id);
  const r1 = m1.body.requests[0] || {};
  check('donor sees distance 1.1 km and patient FIRST name only', r1.distanceKm === 1.1 && r1.patientFirstName === 'Fatima' && !('patientName' in r1) && !('requester' in r1), JSON.stringify(r1).slice(0, 160));
  check('Chand (B+) sees nothing: B+ cannot give to A+', (await call('GET', '/donor/matches', null, d3.token)).body.requests.length === 0);
  check('Danish (25 km away) sees nothing', (await call('GET', '/donor/matches', null, d4.token)).body.requests.length === 0);
  const m6 = (await call('GET', '/donor/matches', null, d6.token)).body;
  check('Faraz (waiting period) is not eligible and sees nothing', m6.eligible === false && m6.requests.length === 0);
  const m5 = (await call('GET', '/donor/matches', null, d5.token)).body;
  check('Ehsan (switched off) is not eligible', m5.eligible === false && m5.requests.length === 0);

  // ---- Renew alerts only NEW matches ----
  await call('PATCH', '/donor/availability', { isAvailable: true }, d5.token); // Ehsan becomes available
  const before2 = outbox.length;
  const renewed = await call('PATCH', `/requests/${id}/renew`, null, req.token);
  await wait(300);
  const sent2 = outbox.slice(before2).map((e) => e.to);
  check('renew: newlyNotified = 1 (only Ehsan)', renewed.body.newlyNotified === 1 && sent2.join() === 'ehsan@t.com', sent2.join());
  check('renew: notifiedCount now 4', renewed.body.request.notifiedCount === 4);

  // ---- Closed requests disappear for donors ----
  await BloodRequest.updateOne({ _id: id }, { expiresAt: new Date(Date.now() - 1000) });
  check('expired request no longer shown to donors', (await call('GET', '/donor/matches', null, d1.token)).body.requests.length === 0);
  const closedDetail = await call('GET', `/requests/${id}`, null, req.token);
  check('expired request: status expired, no matches', closedDetail.body.request.status === 'expired' && closedDetail.body.donors.length === 0);

  // ---- Other blood groups ----
  const oneg = await call('POST', '/requests', requestBody('O-'), req.token);
  check('O- request: only O- donors (Aamir, Irfan; Hamza suspended)', oneg.body.matchedCount === 2, String(oneg.body.matchedCount));
  const abpos = await call('POST', '/requests', requestBody('AB+'), req.token);
  // Aamir O-, Bilal A+, Chand B+, Ehsan A-, Ghani AB+, Irfan O-  (Danish too far, Faraz waiting, Hamza suspended)
  check('AB+ request: every eligible group nearby (6)', abpos.body.matchedCount === 6, String(abpos.body.matchedCount));
  const html = (await (async () => { await wait(200); return outbox.find((e) => e.subject.includes('A+ blood')); })());
  check('emails are plain-text-safe (outbox has text)', !!html);

  // ---- Radius comes from Settings ----
  await Settings.updateOne({ key: 'app' }, { matchRadiusKm: 30 });
  const wide = await call('POST', '/requests', requestBody('O+'), req.token);
  // O+ can receive from O+, O-: Aamir O-, Irfan O-, Danish O+ (25 km, now inside 30 km). Faraz waiting, Hamza suspended.
  check('radius 30 km from Settings: Danish now matches (3)', wide.body.matchedCount === 3, String(wide.body.matchedCount));
  await Settings.updateOne({ key: 'app' }, { matchRadiusKm: 10 });

  // ---- HTML escaping in emails ----
  const { requestAlertEmail } = require(path.join(SERVER_DIR, 'src/services/emailTemplates'));
  const tpl = requestAlertEmail({ firstName: '<i>x</i>', request: { bloodGroup: 'A+', urgency: 'urgent', units: 1, hospitalName: 'Mayo <Hospital>', neededBy: new Date(), notes: '<script>alert(1)</script>' }, distanceKm: 2 });
  check('email HTML escapes user text', !tpl.html.includes('<script>') && tpl.html.includes('&lt;script&gt;') && tpl.html.includes('Mayo &lt;Hospital&gt;') && !tpl.html.includes('<i>x</i>'));

  // ---- Eligibility reminders (rule 3) ----
  const remindersAtStart = await sendEligibilityReminders();
  check('no reminders due yet (Irfan\'s old donation never triggers one)', remindersAtStart === 0, String(remindersAtStart));
  // Faraz's waiting period ends: move nextEligibleDate to yesterday
  await DonorProfile.updateOne({ user: d6.user._id }, { nextEligibleDate: new Date(iso(Date.now() - DAY)) });
  const before3 = outbox.length;
  const sentNow = await sendEligibilityReminders();
  const reminder = outbox.slice(before3).find((e) => e.subject === "You're eligible to donate again");
  check('reminder sent to Faraz', sentNow === 1 && reminder && reminder.to === 'faraz@t.com' && reminder.subject === "You're eligible to donate again", reminder && reminder.subject);
  check('running the job again sends nothing (no duplicates)', (await sendEligibilityReminders()) === 0);
  const [p1, p2] = await Promise.all([sendEligibilityReminders(), sendEligibilityReminders()]);
  check('two jobs at once still send nothing twice', p1 + p2 === 0);
  // A new donation and a new waiting period -> a new reminder when it ends
  await DonorProfile.updateOne({ user: d6.user._id }, { nextEligibleDate: new Date(iso(Date.now())) });
  check('next waiting period ending -> a new reminder', (await sendEligibilityReminders()) === 1);

  console.log(failures ? `\n${failures} FAILURE(S)` : '\nALL PASSED');
  srv.close();
  await require(path.join(SERVER_DIR, 'node_modules/mongoose')).disconnect();
  await mongo.stop();
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
