// General date helpers.
//
// Date-only values from date pickers ("2027-06-11") are stored as midnight UTC of that day.
// To compare them fairly we also turn "today" into midnight UTC of today's date in
// APP_TIME_ZONE (Pakistan), instead of using the current moment.
const { APP_TIME_ZONE } = require('./constants');

const MS_PER_HOUR = 60 * 60 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;

function addDays(date, days) {
  return new Date(new Date(date).getTime() + days * MS_PER_DAY);
}

function addHours(date, hours) {
  return new Date(new Date(date).getTime() + hours * MS_PER_HOUR);
}

// Today's calendar date in Pakistan, as midnight UTC (same format as stored date-only values).
function today() {
  const ymd = new Date().toLocaleDateString('en-CA', { timeZone: APP_TIME_ZONE }); // "2026-12-13"
  return new Date(ymd); // "yyyy-mm-dd" is parsed as midnight UTC
}

// Age in whole years on a given day.
function ageOn(dateOfBirth, onDate = today()) {
  const dob = new Date(dateOfBirth);
  const day = new Date(onDate);
  let age = day.getUTCFullYear() - dob.getUTCFullYear();
  const birthdayNotYetThisYear =
    day.getUTCMonth() < dob.getUTCMonth() ||
    (day.getUTCMonth() === dob.getUTCMonth() && day.getUTCDate() < dob.getUTCDate());
  if (birthdayNotYetThisYear) age -= 1;
  return age;
}

// Whole days from today until a date-only value (0 if it's today or has passed).
function daysUntil(date) {
  if (!date) return 0;
  return Math.max(0, Math.round((new Date(date) - today()) / MS_PER_DAY));
}

// "12 Jun 2027". Date-only values are midnight UTC, so format them in UTC.
function formatDate(date) {
  return new Date(date).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

module.exports = { addDays, addHours, today, ageOn, daysUntil, formatDate };
