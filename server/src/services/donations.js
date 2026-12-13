// Recording a donation — used when a donor logs one themselves AND when a requester confirms
// that a donor donated for their request.
const DonorProfile = require('../models/DonorProfile');
const Donation = require('../models/Donation');
const httpError = require('../utils/httpError');

const MAX_ATTEMPTS = 3;

/**
 * Rule 1: saves the Donation and updates the donor's profile (lastDonationDate, nextEligibleDate,
 * availability OFF + locked). Returns { donation, profile }.
 *
 * The profile uses optimistic concurrency (see DonorProfile.js): if the donor changes their profile
 * at the same moment, our save fails with a VersionError — then we simply load it again and retry.
 */
async function recordDonation({ donorId, date, hospitalName, requestId = null, confirmedBy, gapDays }) {
  let profile;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    profile = await DonorProfile.findOne({ user: donorId });
    if (!profile) throw httpError(404, 'Donor profile not found.');
    profile.recordDonation(date, gapDays);
    try {
      await profile.save(); // saved first: if this fails, no donation is recorded without its lock
      break;
    } catch (err) {
      if (err.name !== 'VersionError' || attempt === MAX_ATTEMPTS) throw err;
    }
  }

  const donation = await Donation.create({ donor: donorId, request: requestId, date, hospitalName, confirmedBy });
  return { donation, profile };
}

module.exports = { recordDonation };
