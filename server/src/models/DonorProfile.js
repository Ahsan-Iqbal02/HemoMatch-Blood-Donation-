const mongoose = require('mongoose');
const { BLOOD_GROUPS } = require('../utils/constants');
const { calcNextEligibleDate, isPastNextEligibleDate } = require('../utils/eligibility');
const { toAreaPoint, AREA_DECIMALS } = require('../utils/geo');

const donorProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },
    dateOfBirth: { type: Date, required: true },
    weight: { type: Number, required: true }, // kg

    // GeoJSON Point. NOTE: coordinates are [longitude, latitude] (lng first!).
    // The exact pin: only ever used for the donor's OWN view (their map, their distances).
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true },
    },

    // The same point rounded to a ~1 km grid (set automatically below). Matching and every
    // distance a REQUESTER can see use this one, so posting many requests from slightly
    // different pins can never reveal more than the donor's ~1 km area.
    areaLocation: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number] },
    },

    // Which contact details the donor agrees to share after accepting a request
    shareEmail: { type: Boolean, default: true },
    sharePhone: { type: Boolean, default: true },

    // Availability toggle + 6-month rule
    isAvailable: { type: Boolean, default: true },
    lastDonationDate: { type: Date, default: null },
    nextEligibleDate: { type: Date, default: null },

    // The nextEligibleDate we already sent the "you're eligible again" email for (rule 3).
    eligibleReminderSentFor: { type: Date, default: null },
  },
  {
    timestamps: true,
    // If two requests change the same profile at the same moment (e.g. "log a donation" and
    // "switch availability on"), the second save fails with a VersionError instead of silently
    // overwriting the first. That keeps the 6-month lock from being bypassed.
    optimisticConcurrency: true,
  }
);

// 2dsphere indexes make "near this point" queries fast. Matching uses areaLocation.
// (With two geo indexes, every $geoNear on this model must say which one: `key`.)
donorProfileSchema.index({ location: '2dsphere' });
donorProfileSchema.index({ areaLocation: '2dsphere' });

// Keep areaLocation in step with location, before every save.
donorProfileSchema.pre('validate', function () {
  if (this.isModified('location') || !this.areaLocation?.coordinates?.length) {
    this.areaLocation = toAreaPoint(this.location);
  }
});

// One-off fix for profiles saved before areaLocation existed (run when the server starts).
donorProfileSchema.statics.backfillAreaLocations = function () {
  const rounded = (i) => ({ $round: [{ $arrayElemAt: ['$location.coordinates', i] }, AREA_DECIMALS] });
  return this.updateMany(
    { 'areaLocation.coordinates': { $exists: false } },
    [{ $set: { areaLocation: { type: 'Point', coordinates: [rounded(0), rounded(1)] } } }]
  );
};

// Rule 1: recording a donation sets lastDonationDate, recalculates nextEligibleDate and
// switches availability OFF, which locks the toggle until nextEligibleDate.
// An older donation than the one we already know about is only kept in the history.
donorProfileSchema.methods.recordDonation = function (date, gapDays) {
  if (this.lastDonationDate && date <= this.lastDonationDate) return;

  this.lastDonationDate = date;
  this.nextEligibleDate = calcNextEligibleDate(date, gapDays);
  if (!isPastNextEligibleDate(this.nextEligibleDate)) {
    this.isAvailable = false;
  } else {
    // A donation from long ago (e.g. entered at sign-up) doesn't lock anything,
    // and there's no point emailing "you're eligible again" about it.
    this.eligibleReminderSentFor = this.nextEligibleDate;
  }
};

donorProfileSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    delete ret.areaLocation; // internal, for matching only
    return ret;
  },
});

module.exports = mongoose.model('DonorProfile', donorProfileSchema);
