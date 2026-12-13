const mongoose = require('mongoose');

// One blood donation by a donor.
const donationSchema = new mongoose.Schema(
  {
    donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Set when the donation was for a HemoMatch request (Phase 4); null when logged by the donor.
    request: { type: mongoose.Schema.Types.ObjectId, ref: 'BloodRequest', default: null },
    date: { type: Date, required: true },
    hospitalName: { type: String, required: true, trim: true },
    // Who recorded it: the donor themselves, or the requester confirming it (Phase 4).
    confirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

donationSchema.index({ donor: 1, date: -1 });

donationSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Donation', donationSchema);
