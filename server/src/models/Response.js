const mongoose = require('mongoose');
const { RESPONSE_STATUSES } = require('../utils/constants');

// A donor's answer to one blood request: accepted or declined.
// A donor can change their mind while the request is open, so there is at most ONE
// Response per (request, donor) — the unique index below makes sure of that.
const responseSchema = new mongoose.Schema(
  {
    request: { type: mongoose.Schema.Types.ObjectId, ref: 'BloodRequest', required: true },
    donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: RESPONSE_STATUSES, required: true },
    respondedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

responseSchema.index({ request: 1, donor: 1 }, { unique: true });
responseSchema.index({ donor: 1 });

responseSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Response', responseSchema);
