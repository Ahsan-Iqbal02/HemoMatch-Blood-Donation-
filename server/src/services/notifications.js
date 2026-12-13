// Who gets told what, and when.
const BloodRequest = require('../models/BloodRequest');
const DonorProfile = require('../models/DonorProfile');
const Settings = require('../models/Settings');
const User = require('../models/User');
const { findMatchingDonors } = require('./matching');
const { sendEmail, sendInBackground } = require('./email');
const { requestAlertEmail, eligibleAgainEmail, donorAcceptedEmail, thankYouEmail } = require('./emailTemplates');
const { emitToUser, emitToUsers } = require('../realtime/socket');
const { today } = require('../utils/dates');
const { MAX_DONORS_NOTIFIED, EVENTS } = require('../utils/constants');

/**
 * Finds the donors matching a request and emails the ones who haven't been emailed about it yet.
 * Called when a request is posted and when it is renewed.
 * Returns { matchedCount, newlyNotified } — the emails themselves go out in the background.
 */
async function notifyMatchedDonors(request) {
  const { matchRadiusKm } = await Settings.getSettings();
  const matches = await findMatchingDonors(request, matchRadiusKm, MAX_DONORS_NOTIFIED);

  const candidates = matches.filter((donor) => !request.notifiedDonors.some((id) => id.equals(donor.userId)));
  let newMatches = [];

  if (candidates.length) {
    // Remember who was alerted, in ONE step that also returns the list as it was just before.
    // If two renewals run at the same moment, only the one that really added a donor emails
    // them — the other sees the donor already in `before` and skips them.
    const before = await BloodRequest.findOneAndUpdate(
      { _id: request._id },
      { $addToSet: { notifiedDonors: { $each: candidates.map((donor) => donor.userId) } } },
      { new: false, projection: { notifiedDonors: 1 } }
    );
    const alreadyThere = before ? before.notifiedDonors : [];
    newMatches = candidates.filter((donor) => !alreadyThere.some((id) => id.equals(donor.userId)));
    // Update our copy too, so the response shows the right "donors alerted" count.
    request.notifiedDonors.push(...newMatches.map((donor) => donor.userId));
  }

  if (newMatches.length) {
    sendInBackground(newMatches.map((donor) => ({
      to: donor.email,
      ...requestAlertEmail({ firstName: donor.firstName, request, distanceKm: donor.distanceKm }),
    })));
    // In-app alert for donors who have HemoMatch open right now (each with their own distance)
    newMatches.forEach((donor) => emitToUser(donor.userId, EVENTS.NEW_REQUEST, {
      requestId: request._id,
      bloodGroup: request.bloodGroup,
      hospitalName: request.hospitalName,
      urgency: request.urgency,
      distanceKm: donor.distanceKm,
    }));
  }

  return { matchedCount: matches.length, newlyNotified: newMatches.length };
}

/**
 * A donor answered a request: tell the requester live, and by email if they accepted.
 * donorView = what the requester may see about this donor (services/requestView.js).
 */
async function notifyResponse(request, donorView) {
  emitToUser(request.requester, EVENTS.RESPONSE, { requestId: request._id, donor: donorView });

  if (donorView.status === 'accepted') {
    const requester = await User.findById(request.requester);
    if (requester) {
      sendInBackground([{
        to: requester.email,
        ...donorAcceptedEmail({ requesterFirstName: requester.name.split(' ')[0], donorFirstName: donorView.firstName, request }),
      }]);
    }
  }
}

/**
 * A request was marked fulfilled. Confirmed donors get a live update + a thank-you email;
 * everyone else who was alerted about it sees it disappear from their list.
 * confirmed = [{ user, profile }] for each donor whose donation was recorded.
 */
function notifyFulfilled(request, confirmed, alertedIds) {
  confirmed.forEach(({ user, profile }) => emitToUser(user._id, EVENTS.DONATION_RECORDED, {
    requestId: request._id,
    hospitalName: request.hospitalName,
    nextEligibleDate: profile.nextEligibleDate,
  }));
  emitToUsers(alertedIds, EVENTS.CLOSED, { requestId: request._id, status: request.status });

  sendInBackground(confirmed.map(({ user, profile }) => ({
    to: user.email,
    ...thankYouEmail({ firstName: user.name.split(' ')[0], hospitalName: request.hospitalName, nextEligibleDate: profile.nextEligibleDate }),
  })));
}

/**
 * Rule 3: emails every donor whose waiting period has ended and who hasn't been reminded yet.
 * Run by the hourly job in jobs/reminderJob.js. Returns how many reminders were sent.
 */
async function sendEligibilityReminders() {
  const due = await DonorProfile.find({
    nextEligibleDate: { $ne: null, $lte: today() },
    isAvailable: false, // the email says "switch it back on" — pointless if it's already on
    $expr: { $ne: ['$eligibleReminderSentFor', '$nextEligibleDate'] },
  }).populate('user', 'name email isSuspended');

  let sent = 0;
  for (const profile of due) {
    // Mark it as sent FIRST, and only if nothing changed meanwhile. If two copies of the job run
    // at once, only one of them gets modifiedCount 1 — so nobody is emailed twice.
    const { modifiedCount } = await DonorProfile.updateOne(
      { _id: profile._id, nextEligibleDate: profile.nextEligibleDate, eligibleReminderSentFor: profile.eligibleReminderSentFor },
      { eligibleReminderSentFor: profile.nextEligibleDate }
    );
    if (!modifiedCount || !profile.user || profile.user.isSuspended) continue;

    try {
      await sendEmail({ to: profile.user.email, ...eligibleAgainEmail({ firstName: profile.user.name.split(' ')[0] }) });
      sent += 1;
    } catch (err) {
      console.error(`Eligibility reminder to ${profile.user.email} failed (will retry next hour):`, err.message);
      // Undo our mark so the next run tries again (only if nothing else changed it meanwhile).
      await DonorProfile.updateOne(
        { _id: profile._id, eligibleReminderSentFor: profile.nextEligibleDate },
        { eligibleReminderSentFor: profile.eligibleReminderSentFor }
      );
    }
  }
  return sent;
}

module.exports = { notifyMatchedDonors, notifyResponse, notifyFulfilled, sendEligibilityReminders };
