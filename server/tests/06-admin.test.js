// Phase 5 API test: admin dashboard, requests review, users, reports, settings, announcements.
const path = require('path');
const { execFileSync } = require('child_process');
const { MongoMemoryServer } = require('mongodb-memory-server');

const SERVER_DIR = path.resolve(__dirname, '..');
const iso = (d) => new Date(d).toISOString().slice(0, 10);
const HOSPITAL = { lat: 31.5204, lng: 74.3587 };

(async () => {
  const mongo = await MongoMemoryServer.create();
  Object.assign(process.env, { MONGO_URI: mongo.getUri('hm5'), JWT_SECRET: 'test', ADMIN_EMAIL: 'admin@t.com', ADMIN_PASSWORD: 'adminpass123', ADMIN_NAME: 'Admin' });
  delete process.env.SMTP_HOST;
  execFileSync('node', ['src/scripts/seedAdmin.js'], { cwd: SERVER_DIR, env: process.env });
  const app = require(path.join(SERVER_DIR, 'src/app'));
  await require(path.join(SERVER_DIR, 'src/config/db'))(process.env.MONGO_URI);
  const srv = app.listen(5070);
  const base = 'http://localhost:5070/api';
  let failures = 0;
  const check = (label, ok, extra = '') => { if (!ok) failures++; console.log(`${ok ? 'PASS' : 'FAIL'} ${label}${extra ? ' — ' + extra : ''}`); };
  const call = async (method, url, body, token) => {
    const res = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
    return { status: res.status, body: await res.json() };
  };

  const admin = (await call('POST', '/auth/login', { email: 'admin@t.com', password: 'adminpass123' })).body;
  const donor = (await call('POST', '/auth/register', { role: 'donor', name: 'Ali Khan', email: 'ali@t.com', phone: '03001234567', password: 'password123', city: 'Johar Town',
    bloodGroup: 'O-', dateOfBirth: '1995-05-10', weight: 70, location: HOSPITAL, shareEmail: true, sharePhone: true })).body;
  const sara = (await call('POST', '/auth/register', { role: 'requester', name: 'Sara Ahmed', email: 'sara@t.com', phone: '03221234567', password: 'password123', city: 'Lahore' })).body;
  const post = () => call('POST', '/requests', { patientName: 'Fatima Bibi', bloodGroup: 'O-', units: 1, hospitalName: 'Mayo', hospitalLocation: HOSPITAL,
    urgency: 'urgent', neededBy: iso(Date.now() + 864e5), notes: '' }, sara.token);
  const r1 = (await post()).body.request;
  await post(); // same patient again -> possible duplicate

  // Dashboard
  const dash = (await call('GET', '/admin/dashboard', null, admin.token)).body;
  check('dashboard counts', dash.counts.donors === 1 && dash.counts.requesters === 1 && dash.counts.activeRequests === 2 && dash.counts.openReports === 0, JSON.stringify(dash.counts));
  check('blood groups: total + available', dash.donorsByBloodGroup['O-'].total === 1 && dash.donorsByBloodGroup['O-'].available === 1);
  check('low-stock warning for groups with < 3 available', dash.lowStock.includes('O-') && dash.lowStock.length === 8 && dash.lowStockThreshold === 3);
  check('donors by area', dash.donorsByArea[0]?.city === 'Johar Town' && dash.donorsByArea[0]?.count === 1);

  // Non-admins are refused everywhere
  for (const [m, u] of [['GET', '/admin/requests'], ['GET', '/admin/users'], ['GET', '/admin/reports'], ['PUT', '/admin/settings'], ['POST', '/admin/announcements']]) {
    check(`requester refused: ${m} ${u}`, (await call(m, u, m === 'GET' ? null : {}, sara.token)).status === 403);
  }

  // Requests review
  const list = (await call('GET', '/admin/requests?status=open', null, admin.token)).body.requests;
  check('admin lists requests with requester + duplicate flag', list.length === 2 && list.every((r) => r.possibleDuplicate) && list[0].requester.name === 'Sara Ahmed');
  check('admin sees no donor ids', !('notifiedDonors' in list[0]));
  const removed = await call('PATCH', `/admin/requests/${r1._id}/remove`, null, admin.token);
  check('admin removes a request', removed.status === 200 && removed.body.request.status === 'removed');
  check('removing twice -> 409', (await call('PATCH', `/admin/requests/${r1._id}/remove`, null, admin.token)).status === 409);
  check('removed request gone from donor list', !(await call('GET', '/donor/matches', null, donor.token)).body.requests.some((r) => r._id === r1._id));

  // Reports
  check('donor reports a request', (await call('POST', '/reports', { targetType: 'request', targetId: r1._id, reason: 'Looks like a fake request' }, donor.token)).status === 201);
  check('same report twice -> 409', (await call('POST', '/reports', { targetType: 'request', targetId: r1._id, reason: 'Again fake' }, donor.token)).status === 409);
  check('requester reports a user', (await call('POST', '/reports', { targetType: 'user', targetId: donor.user._id, reason: 'Was rude on the phone' }, sara.token)).status === 201);
  check("can't report yourself", (await call('POST', '/reports', { targetType: 'user', targetId: sara.user._id, reason: 'Testing myself' }, sara.token)).status === 400);
  check('reason too short -> 400', (await call('POST', '/reports', { targetType: 'user', targetId: donor.user._id, reason: 'no' }, sara.token)).status === 400);
  check('admin cannot use the report form', (await call('POST', '/reports', { targetType: 'user', targetId: donor.user._id, reason: 'Testing admin' }, admin.token)).status === 403);
  const reports = (await call('GET', '/admin/reports', null, admin.token)).body.reports;
  check('admin sees 2 reports with names', reports.length === 2 && reports.some((r) => r.targetUser?.name === 'Ali Khan') && reports.some((r) => r.targetRequest?.patientName === 'Fatima Bibi'));
  const resolved = await call('PATCH', `/admin/reports/${reports[0]._id}/resolve`, null, admin.token);
  check('admin resolves a report', resolved.body.report.status === 'resolved');

  // Users
  const users = (await call('GET', '/admin/users?q=ali', null, admin.token)).body.users;
  check('search users (with blood group, no password)', users.length === 1 && users[0].bloodGroup === 'O-' && !('passwordHash' in users[0]));
  check('verify a user', (await call('PATCH', `/admin/users/${donor.user._id}`, { isVerified: true }, admin.token)).body.user.isVerified === true);
  check('suspend a user', (await call('PATCH', `/admin/users/${sara.user._id}`, { isSuspended: true }, admin.token)).body.user.isSuspended === true);
  check('suspended user is locked out', (await call('GET', '/auth/me', null, sara.token)).status === 403);
  check('admin account cannot be changed', (await call('PATCH', `/admin/users/${admin.user._id}`, { isSuspended: true }, admin.token)).status === 403);
  check('delete a user', (await call('DELETE', `/admin/users/${donor.user._id}`, null, admin.token)).status === 200);
  check('deleted user cannot log in', (await call('POST', '/auth/login', { email: 'ali@t.com', password: 'password123' })).status === 401);

  // Settings
  const s = await call('PUT', '/admin/settings', { donationGapDays: 90, requestExpiryHours: 24, matchRadiusKm: 15 }, admin.token);
  check('admin updates settings', s.status === 200 && s.body.settings.donationGapDays === 90 && s.body.settings.matchRadiusKm === 15);
  check('settings visible to everyone', (await call('GET', '/settings', null, admin.token)).body.requestExpiryHours === 24);
  check('out-of-range settings -> 400', (await call('PUT', '/admin/settings', { donationGapDays: 0, requestExpiryHours: 24, matchRadiusKm: 15 }, admin.token)).status === 400);

  // Announcements
  const a = await call('POST', '/admin/announcements', { title: 'Blood drive at Mayo', body: 'Saturday 10am-4pm, all groups welcome.' }, admin.token);
  check('admin posts an announcement', a.status === 201);
  const donor2 = (await call('POST', '/auth/register', { role: 'donor', name: 'Bilal', email: 'b@t.com', phone: '03001234567', password: 'password123', city: 'Lahore',
    bloodGroup: 'A+', dateOfBirth: '1995-05-10', weight: 70, location: HOSPITAL, shareEmail: true, sharePhone: true })).body;
  const seen = (await call('GET', '/announcements', null, donor2.token)).body.announcements;
  check('donors see announcements', seen.length === 1 && seen[0].title === 'Blood drive at Mayo');
  check('admin deletes it', (await call('DELETE', `/admin/announcements/${a.body.announcement._id}`, null, admin.token)).status === 200);

  console.log(failures ? `\n${failures} FAILURE(S)` : '\nALL PASSED');
  srv.close();
  await require(path.join(SERVER_DIR, 'node_modules/mongoose')).disconnect();
  await mongo.stop();
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
