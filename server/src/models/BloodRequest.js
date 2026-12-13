const mongoose = require('mongoose');
const {
  BLOOD_GROUPS,
  URGENCY_LEVELS,
  REQUEST_STATUSES,
  MAX_UNITS,
  MAX_NOTES_LENGTH,
} = require('../utils/constants');

const bloodRequestSchema = new mongoose.Schema(
  {
    requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    patientName: { type: String, required: true, trim: true },
    bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true }, // the group the patient needs
    units: { type: Number, required: true, min: 1, max: MAX_UNITS },
    hospitalName: { type: String, required: true, trim: true },

    // GeoJSON Point — coordinates are [longitude, latitude]
    hospitalLocation: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true },
    },

    urgency: { type: String, enum: URGENCY_LEVELS, required: true },
    neededBy: { type: Date, required: true },
    notes: { type: String, trim: true, default: '', maxlength: MAX_NOTES_LENGTH },

    status: { type: String, enum: REQUEST_STATUSES, default: 'open' },
    expiresAt: { type: Date, required: true },
    fulfilledAt: { type: Date, default: null },

    // Donors who were emailed about this request (so renewing it doesn't email them twice).
    // Private: only the COUNT is ever sent to the frontend (see toJSON below).
    notifiedDonors: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

// For "find requests near a donor" in Phase 3.
bloodRequestSchema.index({ hospitalLocation: '2dsphere' });
bloodRequestSchema.index({ requester: 1, createdAt: -1 });
bloodRequestSchema.index({ status: 1, expiresAt: 1 });

// Marks every open request whose time is up as "expired".
// Called before requests are listed, so nobody ever sees an out-of-date status.
bloodRequestSchema.statics.expireOld = function () {
  return this.updateMany({ status: 'open', expiresAt: { $lte: new Date() } }, { status: 'expired' });
};

bloodRequestSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    // Never reveal WHICH donors were alerted, only how many.
    ret.notifiedCount = (ret.notifiedDonors || []).length;
    delete ret.notifiedDonors;
    return ret;
  },
});

module.exports = mongoose.model('BloodRequest', bloodRequestSchema);
