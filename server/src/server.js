// Entry point: load env vars, connect to MongoDB, start background jobs, then the HTTP server
// (Express for the API + Socket.io for live updates, sharing one port).
require('dotenv').config();

const http = require('http');
const app = require('./app');
const connectDB = require('./config/db');
const DonorProfile = require('./models/DonorProfile');
const { initSocket } = require('./realtime/socket');
const { startReminderJob } = require('./jobs/reminderJob');
const { isConfigured: emailConfigured } = require('./services/email');

const REQUIRED_ENV = ['MONGO_URI', 'JWT_SECRET'];
const missing = REQUIRED_ENV.filter((key) => !process.env[key]);
if (missing.length) {
  console.error(`Missing environment variables: ${missing.join(', ')}. Copy .env.example to .env.`);
  process.exit(1);
}

const PORT = process.env.PORT || 5000;

connectDB(process.env.MONGO_URI).then(async () => {
  // Profiles saved before matching-by-area existed get their ~1 km area point now.
  await DonorProfile.backfillAreaLocations();

  if (!emailConfigured()) {
    console.log('Email: no SMTP settings in .env, so emails are printed here instead of being sent.');
  }
  startReminderJob(); // hourly "you're eligible to donate again" emails

  const server = http.createServer(app);
  initSocket(server); // live updates on the same port as the API
  server.listen(PORT, () => console.log(`HemoMatch API running on http://localhost:${PORT}`));
});
