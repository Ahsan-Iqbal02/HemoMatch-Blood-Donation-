const bcrypt = require('bcryptjs');
const User = require('../models/User');
const DonorProfile = require('../models/DonorProfile');
const Settings = require('../models/Settings');
const { signToken } = require('../utils/token');
const { toPoint } = require('../utils/geo');

const SALT_ROUNDS = 10;

// Creates the donor's profile from the registration form.
async function createDonorProfile(userId, data) {
  const profile = new DonorProfile({
    user: userId,
    bloodGroup: data.bloodGroup,
    dateOfBirth: data.dateOfBirth,
    weight: data.weight,
    location: toPoint(data.location),
    shareEmail: data.shareEmail,
    sharePhone: data.sharePhone,
  });

  // A donor who donated recently starts as unavailable (locked) until eligible again.
  if (data.lastDonationDate) {
    const { donationGapDays } = await Settings.getSettings();
    profile.recordDonation(new Date(data.lastDonationDate), donationGapDays);
  }

  return profile.save();
}

// POST /api/auth/register
async function register(req, res) {
  const { role, name, email, phone, password, city } = req.body;

  if (await User.exists({ email })) {
    return res.status(409).json({ message: 'An account with this email already exists.' });
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({ role, name, email, phone, passwordHash, city });

  if (role === 'donor') {
    try {
      await createDonorProfile(user._id, req.body);
    } catch (err) {
      // Don't leave a half-registered donor behind.
      await User.deleteOne({ _id: user._id });
      throw err;
    }
  }

  res.status(201).json({ token: signToken(user), user });
}

// POST /api/auth/login
async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');

  // Same message for "no such user" and "wrong password" so attackers can't tell which.
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: 'Incorrect email or password.' });
  }
  if (user.isSuspended) {
    return res.status(403).json({ message: 'Your account has been suspended. Contact the admin.' });
  }

  res.json({ token: signToken(user), user });
}

// GET /api/auth/me  — who is logged in (used by the frontend on page refresh)
async function getMe(req, res) {
  res.json({ user: req.user });
}

module.exports = { register, login, getMe };
