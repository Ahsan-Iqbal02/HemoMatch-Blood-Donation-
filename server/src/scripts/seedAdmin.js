// Creates the admin account from .env values. Run with: npm run seed:admin
// Admins never self-register, so this is the only way to create one.
require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/User');

async function seedAdmin() {
  const { MONGO_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PHONE, ADMIN_PASSWORD } = process.env;

  if (!MONGO_URI || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('Set MONGO_URI, ADMIN_EMAIL and ADMIN_PASSWORD in server/.env first.');
  }
  if (ADMIN_PASSWORD.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters.');
  }

  await connectDB(MONGO_URI);

  const email = ADMIN_EMAIL.toLowerCase();
  const existing = await User.findOne({ email });

  if (existing) {
    if (existing.role !== 'admin') {
      throw new Error(`${email} is already registered as a ${existing.role}. Use a different ADMIN_EMAIL.`);
    }
    console.log(`Admin ${email} already exists. Nothing to do.`);
    return;
  }

  await User.create({
    name: ADMIN_NAME || 'HemoMatch Admin',
    email,
    phone: ADMIN_PHONE || '-',
    passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 10),
    role: 'admin',
    isVerified: true,
  });
  console.log(`Admin account created: ${email}`);
}

seedAdmin()
  .catch((err) => {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
