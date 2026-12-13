const Settings = require('../models/Settings');

// GET /api/settings — the numbers the frontend shows in messages
// (e.g. "requests expire after 48 hours"). Editing comes in Phase 5 (admin only).
async function getSettings(req, res) {
  const { donationGapDays, requestExpiryHours, matchRadiusKm } = await Settings.getSettings();
  res.json({ donationGapDays, requestExpiryHours, matchRadiusKm });
}

module.exports = { getSettings };
