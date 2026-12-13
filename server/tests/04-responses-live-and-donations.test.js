// Phase 4 API test: accept/decline, contact sharing, live events (Socket.io), fulfil + donations.
const path = require('path');
const http = require('http');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { io: connect } = require('socket.io-client');

const SERVER_DIR = path.resolve(__dirname, '..');
const PORT = 5058;
const DAY = 864e5;
const iso = (d) => new Date(d).toISOString().slice(0, 10);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const HOSPITAL = { lat: 31.5204, lng: 74.3587 };
const north = (km) => ({ lat: HOSPITAL.lat + km / 111.2, lng: HOSPITAL.lng });

(async () => {
  const mongo = await MongoMemoryServer.create();
  Object.assign(process.env, { MONGO_URI: mongo.getUri('hm4'), JWT_SECRET: 'test', CLIENT_URL: 'http://localhost:5173' });
  delete process.env.SMTP_HOST;
  const app = require(path.join(SERVER_DIR, 'src/app'));
  await require(path.join(SERVER_DIR, 'src/config/db'))(process.env.MONGO_URI);
  const { initSocket } = require(path.join(SERVER_DIR, 'src/realtime/socket'));
  const User = require(path.join(SERVER_DIR, 'src/models/User'));
  const DonorProfile = require(path.join(SERVER_DIR, 'src/models/DonorProfile'));
  const Donation = require(path.join(SERVER_DIR, 'src/models/Donation'));
  const BloodRequest = require(path.join(SERVER_DIR, 'src/models/BloodRequest'));
  const { outbox } = require(path.join(SERVER_DIR, 'src/services/email'));
  const server = http.createServer(app);
  initSocket(server);
  await new Promise((r) => server.listen(PORT, r));
  const base = `http://localhost:${PORT}/api`;

  let failures = 0;
  const check = (label, ok, extra = '') => { if (!ok) failures++; console.log(`${ok ? 'PASS' : 'FAIL'} ${label}${extra ? ' — ' + extra : ''}`); };
  async function call(method, url, body, token) {
    const res = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
    return { status: res.status, body: await res.json() };
  }
  const donor = async (key, bloodGroup, location, extra = {}) => (await call('POST', '/auth/register', { role: 'donor', name: `${key} Khan`, email: `${key.toLowerCase()}@t.com`,
    phone: '03001234567', password: 'password123', city: 'Lahore', bloodGroup, dateOfBirth: '1995-05-10', weight: 70, location, shareEmail: true, sharePhone: true, ...extra })).body;
  const requester = async (key) => (await call('POST', '/auth/register', { role: 'requester', name: `${key} Ahmed`, email: `${key.toLowerCase()}@t.com`, phone: '03221234567', password: 'password123', city: 'Lahore' })).body;

  // Live connections collect the events they receive
  const sockets = [];
  function listen(token) {
    const events = [];
    const socket = connect(`http://localhost:${PORT}`, { auth: { token }, transports: ['websocket'], reconnection: false });
    socket.onAny((event, payload) => events.push({ event, payload }));
    sockets.push(socket);
    return new Promise((resolve) => {
      socket.on('connect', () => resolve({ socket, events, ok: true }));
      socket.on('connect_error', (err) => resolve({ socket, events, ok: false, error: err.message }));
    });
  }

  const ali = await donor('Ali', 'O-', north(1.2), { sharePhone: false }); // shares email only
  const bilal = await donor('Bilal', 'B+', north(3.6));
  const chand = await donor('Chand', 'A+', north(2)); // A+ can't give to B+
  const dawood = await donor('Dawood', 'O-', north(30)); // too far
  const ehsan = await donor('Ehsan', 'O+', north(2.5)); // will stay "pending"
  const sara = await requester('Sara');
  const omar = await requester('Omar');

  const live = {
    sara: await listen(sara.token), ali: await listen(ali.token), bilal: await listen(bilal.token),
    chand: await listen(chand.token), ehsan: await listen(ehsan.token),
  };
  check('logged-in users can connect live', Object.values(live).every((l) => l.ok));
  check('bad token cannot connect', (await listen('garbage')).ok === false);
  await User.updateOne({ email: 'dawood@t.com' }, { isSuspended: true });
  check('suspended user cannot connect', (await listen(dawood.token)).ok === false);
  await User.updateOne({ email: 'dawood@t.com' }, { isSuspended: false });

  // ---- New request -> live alert to matched donors only ----
  const posted = await call('POST', '/requests', { patientName: 'Fatima Bibi', bloodGroup: 'B+', units: 2, hospitalName: 'Mayo Hospital',
    hospitalLocation: HOSPITAL, urgency: 'critical', neededBy: iso(Date.now() + DAY), notes: '' }, sara.token);
  const id = posted.body.request._id;
  await wait(300);
  const newFor = (l) => l.events.filter((e) => e.event === 'request:new');
  check('Ali, Bilal, Ehsan get a live "request:new"', newFor(live.ali).length === 1 && newFor(live.bilal).length === 1 && newFor(live.ehsan).length === 1);
  check('…with their own distance', newFor(live.ali)[0]?.payload.distanceKm === 1.2 && newFor(live.bilal)[0]?.payload.distanceKm === 3.6);
  check('Chand (incompatible) and Sara get nothing', newFor(live.chand).length === 0 && newFor(live.sara).length === 0);

  // ---- Who may answer ----
  check('Chand (incompatible) cannot accept (409)', (await call('PUT', `/donor/requests/${id}/response`, { status: 'accepted' }, chand.token)).status === 409);
  check('Dawood (30 km away) cannot accept (409)', (await call('PUT', `/donor/requests/${id}/response`, { status: 'accepted' }, dawood.token)).status === 409);
  check('bad status rejected (400)', (await call('PUT', `/donor/requests/${id}/response`, { status: 'maybe' }, ali.token)).status === 400);
  check('requester cannot use the donor route (403)', (await call('PUT', `/donor/requests/${id}/response`, { status: 'accepted' }, sara.token)).status === 403);
  check('unknown request (404)', (await call('PUT', '/donor/requests/0123456789abcdef01234567/response', { status: 'accepted' }, ali.token)).status === 404);

  // ---- Accept / decline -> live update to the requester, with contact only when accepted ----
  const before = outbox.length;
  const acc = await call('PUT', `/donor/requests/${id}/response`, { status: 'accepted' }, ali.token);
  check('Ali accepts (200)', acc.status === 200 && acc.body.myResponse === 'accepted');
  await call('PUT', `/donor/requests/${id}/response`, { status: 'declined' }, bilal.token);
  await wait(300);
  const responses = live.sara.events.filter((e) => e.event === 'request:response').map((e) => e.payload.donor);
  const aliLive = responses.find((d) => d.firstName === 'Ali');
  const bilalLive = responses.find((d) => d.firstName === 'Bilal');
  check('Sara gets Ali\'s answer live, with shared email only', aliLive?.status === 'accepted' && aliLive.contact?.email === 'ali@t.com' && !('phone' in aliLive.contact), JSON.stringify(aliLive?.contact));
  check('Sara gets Bilal\'s decline live, without contact', bilalLive?.status === 'declined' && bilalLive.contact === null);
  check('other users don\'t get Sara\'s events', [live.ali, live.bilal, live.chand, live.ehsan].every((l) => !l.events.some((e) => e.event === 'request:response')));
  const acceptMail = outbox.slice(before).find((e) => e.to === 'sara@t.com');
  check('Sara is emailed when Ali accepts', acceptMail?.subject === 'Ali accepted your blood request', acceptMail?.subject);
  check('…and the email does not contain the contact details', acceptMail && !acceptMail.text.includes('ali@t.com'));

  // ---- Requester's view ----
  let detail = (await call('GET', `/requests/${id}`, null, sara.token)).body;
  check('donor list order: accepted, pending, declined', detail.donors.map((d) => `${d.firstName}:${d.status}`).join() === 'Ali:accepted,Ehsan:pending,Bilal:declined',
    detail.donors.map((d) => `${d.firstName}:${d.status}`).join());
  check('only the accepted donor has contact details', detail.donors.filter((d) => d.contact).map((d) => d.firstName).join() === 'Ali');
  check('no emails/phones anywhere else in the response', !JSON.stringify(detail.donors.filter((d) => d.status !== 'accepted')).match(/@t\.com|0300/));
  check('dashboard: acceptedCount 1', (await call('GET', '/requester/dashboard', null, sara.token)).body.requests[0].acceptedCount === 1);
  check("Omar can't see Sara's request (404)", (await call('GET', `/requests/${id}`, null, omar.token)).status === 404);

  // ---- Changing one's mind ----
  check('Ali can withdraw', (await call('PUT', `/donor/requests/${id}/response`, { status: 'declined' }, ali.token)).body.myResponse === 'declined');
  check('…and accept again', (await call('PUT', `/donor/requests/${id}/response`, { status: 'accepted' }, ali.token)).body.myResponse === 'accepted');
  const aliMatches = (await call('GET', '/donor/matches', null, ali.token)).body.requests;
  check('Ali\'s matches show myResponse = accepted', aliMatches.find((r) => r._id === id)?.myResponse === 'accepted');

  // ---- Fulfil ----
  check("Omar can't fulfil Sara's request (404)", (await call('POST', `/requests/${id}/fulfill`, { donorIds: [] }, omar.token)).status === 404);
  check('cannot confirm a donor who declined (400)', (await call('POST', `/requests/${id}/fulfill`, { donorIds: [bilal.user._id] }, sara.token)).status === 400);
  check('donorIds must be a list (400)', (await call('POST', `/requests/${id}/fulfill`, { donorIds: 'x' }, sara.token)).status === 400);
  const before2 = outbox.length;
  const done = await call('POST', `/requests/${id}/fulfill`, { donorIds: [ali.user._id] }, sara.token);
  check('fulfil with Ali (200, 1 confirmed)', done.status === 200 && done.body.request.status === 'fulfilled' && done.body.confirmedCount === 1, done.body.message);
  await wait(300);
  const aliProfile = await DonorProfile.findOne({ user: ali.user._id });
  check('rule 1: Ali is now locked (unavailable, next eligible in 180 days)',
    aliProfile.isAvailable === false && iso(aliProfile.lastDonationDate) === new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' }) &&
    Math.round((aliProfile.nextEligibleDate - aliProfile.lastDonationDate) / DAY) === 180);
  const donation = await Donation.findOne({ donor: ali.user._id });
  check('donation recorded with request + confirmed by Sara', donation && String(donation.request) === id && String(donation.confirmedBy) === String(sara.user._id) && donation.hospitalName === 'Mayo Hospital');
  check('Ali gets "donation:recorded" live', live.ali.events.some((e) => e.event === 'donation:recorded' && e.payload.requestId === id));
  check('Bilal and Ehsan get "request:closed" live', [live.bilal, live.ehsan].every((l) => l.events.some((e) => e.event === 'request:closed' && e.payload.requestId === id)));
  check('Ali gets a thank-you email', outbox.slice(before2).some((e) => e.to === 'ali@t.com' && e.subject === 'Thank you for donating blood'));
  check('fulfilling twice is refused (409)', (await call('POST', `/requests/${id}/fulfill`, { donorIds: [] }, sara.token)).status === 409);
  check('renewing a fulfilled request is refused (409)', (await call('PATCH', `/requests/${id}/renew`, null, sara.token)).status === 409);
  check('answering a fulfilled request is refused (409)', (await call('PUT', `/donor/requests/${id}/response`, { status: 'accepted' }, ehsan.token)).status === 409);
  detail = (await call('GET', `/requests/${id}`, null, sara.token)).body;
  const aliAfter = detail.donors.find((d) => d.firstName === 'Ali');
  check('after fulfilling: Ali marked donated, contact still visible, no pending donors', aliAfter?.donated === true && aliAfter.contact?.email === 'ali@t.com' && !detail.donors.some((d) => d.status === 'pending'));
  check('fulfilled request gone from donor lists', !(await call('GET', '/donor/matches', null, bilal.token)).body.requests.some((r) => r._id === id));

  // ---- Fulfil with nobody confirmed; expired requests ----
  const second = (await call('POST', '/requests', { patientName: 'Zara Khan', bloodGroup: 'B+', units: 1, hospitalName: 'Mayo Hospital', hospitalLocation: HOSPITAL,
    urgency: 'normal', neededBy: iso(Date.now() + DAY), notes: '' }, sara.token)).body.request;
  const empty = await call('POST', `/requests/${second._id}/fulfill`, { donorIds: [] }, sara.token);
  check('fulfil with no donors (blood came from elsewhere)', empty.status === 200 && empty.body.confirmedCount === 0);
  const third = (await call('POST', '/requests', { patientName: 'Noor', bloodGroup: 'B+', units: 1, hospitalName: 'Mayo Hospital', hospitalLocation: HOSPITAL,
    urgency: 'normal', neededBy: iso(Date.now() + DAY), notes: '' }, sara.token)).body.request;
  await BloodRequest.updateOne({ _id: third._id }, { expiresAt: new Date(Date.now() - 1000) });
  check('answering an expired request is refused (409)', (await call('PUT', `/donor/requests/${third._id}/response`, { status: 'accepted' }, bilal.token)).status === 409);

  // ---- Logging a donation still works (now through the shared service) ----
  const logged = await call('POST', '/donor/donations', { date: iso(Date.now()), hospitalName: 'Services Hospital' }, ehsan.token);
  check('donor can still log a donation themselves', logged.status === 201 && logged.body.profile.isAvailable === false);

  console.log(failures ? `\n${failures} FAILURE(S)` : '\nALL PASSED');
  sockets.forEach((s) => s.disconnect());
  server.close();
  await require(path.join(SERVER_DIR, 'node_modules/mongoose')).disconnect();
  await mongo.stop();
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
