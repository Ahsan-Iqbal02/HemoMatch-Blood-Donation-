// Phase 1 smoke test: in-memory Mongo + real server code.
const path = require('path');
const { execFileSync } = require('child_process');
const { MongoMemoryServer } = require('mongodb-memory-server');

const SERVER_DIR = path.resolve(__dirname, '..');

(async () => {
  const mongo = await MongoMemoryServer.create();
  const env = {
    MONGO_URI: mongo.getUri('hemomatch'),
    JWT_SECRET: 'test-secret',
    ADMIN_EMAIL: 'admin@test.com',
    ADMIN_PASSWORD: 'adminpass123',
    ADMIN_NAME: 'Admin',
    ADMIN_PHONE: '03000000000',
    PORT: '5055',
  };
  Object.assign(process.env, env);

  // Seed admin twice (second run must be a no-op)
  for (let i = 0; i < 2; i++) {
    console.log('seed:', execFileSync('node', ['src/scripts/seedAdmin.js'], { cwd: SERVER_DIR, env: process.env }).toString().trim());
  }

  const app = require(path.join(SERVER_DIR, 'src/app'));
  const connectDB = require(path.join(SERVER_DIR, 'src/config/db'));
  await connectDB(env.MONGO_URI);
  const srv = app.listen(5055);
  const base = 'http://localhost:5055/api';

  let failures = 0;
  async function call(label, method, url, body, token, expect) {
    const res = await fetch(base + url, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: body && JSON.stringify(body),
    });
    const json = await res.json();
    const ok = res.status === expect;
    if (!ok) failures++;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${label} -> ${res.status} ${json.message || ''}`);
    return json;
  }

  const donor = {
    role: 'donor', name: 'Ali Khan', email: 'Ali@Test.com', phone: '03001234567', password: 'password123',
    city: 'Lahore', bloodGroup: 'O-', dateOfBirth: '1995-05-10', weight: 70,
    location: { lat: 31.52, lng: 74.35 }, shareEmail: true, sharePhone: false,
    lastDonationDate: new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10),
  };
  const d = await call('register donor', 'POST', '/auth/register', donor, null, 201);
  await call('duplicate email', 'POST', '/auth/register', donor, null, 409);
  await call('underage donor', 'POST', '/auth/register', { ...donor, email: 'kid@test.com', dateOfBirth: '2015-01-01' }, null, 400);
  await call('light donor', 'POST', '/auth/register', { ...donor, email: 'light@test.com', weight: 45 }, null, 400);
  await call('no contact shared', 'POST', '/auth/register', { ...donor, email: 'nc@test.com', shareEmail: false }, null, 400);
  await call('no location', 'POST', '/auth/register', { ...donor, email: 'nl@test.com', location: undefined }, null, 400);
  await call('role admin rejected', 'POST', '/auth/register', { ...donor, email: 'x@test.com', role: 'admin' }, null, 400);

  const r = await call('register requester', 'POST', '/auth/register',
    { role: 'requester', name: 'Sara', email: 'sara@test.com', phone: '03111234567', password: 'password123', city: 'Lahore' }, null, 201);

  await call('login wrong pw', 'POST', '/auth/login', { email: 'ali@test.com', password: 'nope12345' }, null, 401);
  const a = await call('login admin', 'POST', '/auth/login', { email: 'admin@test.com', password: 'adminpass123' }, null, 200);
  const dl = await call('login donor (mixed-case email)', 'POST', '/auth/login', { email: 'ALI@test.com', password: 'password123' }, null, 200);
  console.log('  passwordHash leaked?', JSON.stringify(dl).includes('passwordHash'));

  await call('me without token', 'GET', '/auth/me', null, null, 401);
  await call('me with bad token', 'GET', '/auth/me', null, 'garbage', 401);
  await call('me donor', 'GET', '/auth/me', null, d.token, 200);

  const dd = await call('donor dashboard', 'GET', '/donor/dashboard', null, d.token, 200);
  console.log('  donor eligibility:', JSON.stringify(dd.eligibility), 'isAvailable:', dd.profile.isAvailable);
  await call('requester -> donor dash', 'GET', '/donor/dashboard', null, r.token, 403);
  await call('donor -> admin dash', 'GET', '/admin/dashboard', null, d.token, 403);
  await call('requester dashboard', 'GET', '/requester/dashboard', null, r.token, 200);
  const ad = await call('admin dashboard', 'GET', '/admin/dashboard', null, a.token, 200);
  console.log('  admin data:', JSON.stringify(ad));

  // Suspended user is blocked
  const User = require(path.join(SERVER_DIR, 'src/models/User'));
  await User.updateOne({ email: 'sara@test.com' }, { isSuspended: true });
  await call('suspended login', 'POST', '/auth/login', { email: 'sara@test.com', password: 'password123' }, null, 403);
  await call('suspended token', 'GET', '/auth/me', null, r.token, 403);

  console.log(failures ? `\n${failures} FAILURE(S)` : '\nALL PASSED');
  srv.close();
  await require(path.join(SERVER_DIR, 'node_modules/mongoose')).disconnect();
  await mongo.stop();
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
