// Background job: once an hour, email donors whose waiting period has ended (rule 3).
//
// Note for deployment: a free Render server goes to sleep when nobody uses it, and then this
// job doesn't run either. The reminder is simply sent the next time the server wakes up —
// sendEligibilityReminders() always catches up on everything that is due.
const { sendEligibilityReminders } = require('../services/notifications');

const ONE_HOUR = 60 * 60 * 1000;

function runOnce() {
  sendEligibilityReminders()
    .then((sent) => sent && console.log(`Sent ${sent} "eligible again" reminder(s).`))
    .catch((err) => console.error('Reminder job failed:', err.message));
}

function startReminderJob() {
  runOnce(); // straight away when the server starts…
  return setInterval(runOnce, ONE_HOUR); // …and then every hour
}

module.exports = { startReminderJob };
