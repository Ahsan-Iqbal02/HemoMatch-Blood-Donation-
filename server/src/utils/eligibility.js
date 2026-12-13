// The donor "6-month rule" (see HEMOMATCH_SPEC.md → Availability toggle).
const { addDays, daysUntil, today } = require('./dates');

// nextEligibleDate = lastDonationDate + gap. No previous donation => no lock (null).
function calcNextEligibleDate(lastDonationDate, gapDays) {
  return lastDonationDate ? addDays(lastDonationDate, gapDays) : null;
}

// True from the morning of nextEligibleDate (Pakistan time), or if the donor never donated.
function isPastNextEligibleDate(nextEligibleDate) {
  return !nextEligibleDate || today() >= new Date(nextEligibleDate);
}

// What the frontend needs to show the donor's status.
function eligibilitySummary(profile) {
  const eligibleByDate = isPastNextEligibleDate(profile.nextEligibleDate);
  return {
    eligibleByDate,
    daysLeft: daysUntil(profile.nextEligibleDate),
    // Rule 5: a donor shows up in matching only if the toggle is ON and the date has passed
    visibleInMatching: profile.isAvailable && eligibleByDate,
  };
}

module.exports = { calcNextEligibleDate, isPastNextEligibleDate, eligibilitySummary };
