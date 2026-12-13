const mongoose = require('mongoose');
const {
  DEFAULT_DONATION_GAP_DAYS,
  DEFAULT_REQUEST_EXPIRY_HOURS,
  DEFAULT_MATCH_RADIUS_KM,
} = require('../utils/constants');

// App-wide settings. There is only ever ONE settings document (key: 'app'); the admin edits it in Phase 5.
const settingsSchema = new mongoose.Schema(
  {
    // A fixed, unique key lets MongoDB itself refuse a second settings document.
    key: { type: String, default: 'app', unique: true, immutable: true },
    donationGapDays: { type: Number, default: DEFAULT_DONATION_GAP_DAYS, min: 1 },
    requestExpiryHours: { type: Number, default: DEFAULT_REQUEST_EXPIRY_HOURS, min: 1 },
    matchRadiusKm: { type: Number, default: DEFAULT_MATCH_RADIUS_KM, min: 1 },
  },
  { timestamps: true }
);

// Returns the settings, creating them with the defaults the first time.
// "Find it, or insert it if missing" in ONE database operation (an upsert), so two requests
// arriving at the same moment can't both create a settings document.
settingsSchema.statics.getSettings = async function () {
  await this.init(); // waits (once) until the unique index on `key` exists on a brand-new database
  return this.findOneAndUpdate(
    { key: 'app' },
    { $setOnInsert: { key: 'app' } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
};

module.exports = mongoose.model('Settings', settingsSchema);
