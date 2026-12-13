// Sends emails with Nodemailer.
//
// - With SMTP settings in .env (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM), emails
//   are really sent — e.g. through Gmail (with an App Password) or Brevo's free plan.
// - Without them (local development), nothing is sent: each email is printed to the console and
//   kept in `outbox`, so the app works without any email account.
const nodemailer = require('nodemailer');

const outbox = []; // development only: the last emails that WOULD have been sent
let transporter = null;

function isConfigured() {
  return Boolean(process.env.SMTP_HOST);
}

// Created on first use, after .env has been loaded.
function getTransporter() {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT || 587);
    transporter = isConfigured()
      ? nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port,
          secure: port === 465, // 465 = SSL; 587 = STARTTLS
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        })
      : nodemailer.createTransport({ jsonTransport: true }); // builds the email but doesn't send it
  }
  return transporter;
}

// sendEmail({ to, subject, text, html })
async function sendEmail({ to, subject, text, html }) {
  const from = process.env.EMAIL_FROM || 'HemoMatch <no-reply@hemomatch.local>';
  const info = await getTransporter().sendMail({ from, to, subject, text, html });

  if (!isConfigured()) {
    outbox.push({ to, subject, text, sentAt: new Date() });
    if (outbox.length > 100) outbox.shift();
    console.log(`[email not sent: no SMTP configured] To: ${to} | ${subject}`);
  }
  return info;
}

// Sends a list of emails one after another WITHOUT making the caller wait.
// One failed email is logged and doesn't stop the others.
function sendInBackground(emails) {
  (async () => {
    for (const email of emails) {
      try {
        await sendEmail(email);
      } catch (err) {
        console.error(`Email to ${email.to} failed:`, err.message);
      }
    }
  })();
}

module.exports = { sendEmail, sendInBackground, outbox, isConfigured };
