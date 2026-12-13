// The emails HemoMatch sends. Each function returns { subject, text, html }.
// Email apps ignore most CSS, so the HTML uses simple tables and inline styles.
const { formatDate } = require('../utils/dates');

const BRAND = '#e11d48';
const appUrl = () => process.env.CLIENT_URL || 'http://localhost:5173';

// Text typed by users (hospital names, notes) must never be able to inject HTML into an email.
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const prettyGroup = (group) => group.replace('-', '−');
const URGENCY_LABELS = { critical: 'Critical', urgent: 'Urgent', normal: 'Normal' };

// Shared frame: red header, white card, small footer.
function layout(heading, bodyHtml, button) {
  return `<!doctype html>
<html><body style="margin:0;background:#fafaf9;font-family:Arial,Helvetica,sans-serif;color:#1c1917">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e7e5e4">
        <tr><td style="background:${BRAND};padding:20px 28px;color:#ffffff;font-size:20px;font-weight:bold">HemoMatch</td></tr>
        <tr><td style="padding:28px">
          <h1 style="margin:0 0 16px;font-size:22px;color:#1c1917">${heading}</h1>
          ${bodyHtml}
          <p style="margin:28px 0 0"><a href="${button.url}" style="display:inline-block;background:${BRAND};color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 24px;border-radius:999px">${button.label}</a></p>
        </td></tr>
      </table>
      <p style="font-size:12px;color:#78716c;margin:16px 0 0">You get this email because you're a HemoMatch donor. Every drop counts.</p>
    </td></tr>
  </table>
</body></html>`;
}

// Sent to each matched donor when a request is posted (or renewed and they're newly matched).
function requestAlertEmail({ firstName, request, distanceKm }) {
  const group = prettyGroup(request.bloodGroup);
  const urgency = URGENCY_LABELS[request.urgency];
  const subject = `${urgency}: ${group} blood needed ${distanceKm} km from you`;

  const rows = [
    ['Blood group needed', group],
    ['Units', String(request.units)],
    ['Hospital', request.hospitalName],
    ['Distance', `${distanceKm} km from your location`],
    ['Needed by', formatDate(request.neededBy)],
  ];

  const text = [
    `Hi ${firstName},`,
    '',
    `Someone near you needs ${group} blood, and you're a compatible donor.`,
    ...rows.map(([label, value]) => `${label}: ${value}`),
    request.notes ? `Notes: ${request.notes}` : '',
    '',
    `See the request: ${appUrl()}/donor`,
  ].join('\n');

  const html = layout(
    `${escapeHtml(group)} blood needed near you`,
    `<p style="margin:0 0 16px;line-height:1.5">Hi ${escapeHtml(firstName)}, someone near you needs blood and you're a compatible donor.
       <strong style="color:${BRAND}">${escapeHtml(urgency)}</strong> request.</p>
     <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;font-size:14px">
       ${rows.map(([label, value]) => `<tr><td style="padding:6px 0;color:#78716c">${label}</td><td style="padding:6px 0;font-weight:bold;text-align:right">${escapeHtml(value)}</td></tr>`).join('')}
     </table>
     ${request.notes ? `<p style="margin:16px 0 0;padding:12px;background:#fafaf9;border-radius:8px;font-size:14px">${escapeHtml(request.notes)}</p>` : ''}`,
    { url: `${appUrl()}/donor`, label: 'See the request' }
  );

  return { subject, text, html };
}

// Rule 3: sent on the day a donor's waiting period ends.
function eligibleAgainEmail({ firstName }) {
  const subject = "You're eligible to donate again";
  const text = [
    `Hi ${firstName},`,
    '',
    'Your waiting period is over, so you can donate blood again.',
    'Switch your availability back on to start receiving matching requests:',
    `${appUrl()}/donor/profile`,
  ].join('\n');

  const html = layout(
    "You're eligible to donate again",
    `<p style="margin:0;line-height:1.5">Hi ${escapeHtml(firstName)}, your waiting period is over, so you can donate blood again.
       Switch your availability back on to start receiving matching requests near you.</p>`,
    { url: `${appUrl()}/donor/profile`, label: 'Turn on availability' }
  );

  return { subject, text, html };
}

// To the requester: a donor said yes. (The contact details are on the website, not in the email.)
function donorAcceptedEmail({ requesterFirstName, donorFirstName, request }) {
  const subject = `${donorFirstName} accepted your blood request`;
  const url = `${appUrl()}/requester/requests/${request._id}`;
  const text = [
    `Hi ${requesterFirstName},`,
    '',
    `${donorFirstName} has accepted your request for ${request.patientName} (${prettyGroup(request.bloodGroup)}, ${request.hospitalName}).`,
    "Open HemoMatch to see the contact details they've shared and arrange the donation:",
    url,
  ].join('\n');

  const html = layout(
    `${escapeHtml(donorFirstName)} accepted your request`,
    `<p style="margin:0;line-height:1.5">Hi ${escapeHtml(requesterFirstName)}, good news: <strong>${escapeHtml(donorFirstName)}</strong>
       has accepted your request for ${escapeHtml(request.patientName)} (${escapeHtml(prettyGroup(request.bloodGroup))},
       ${escapeHtml(request.hospitalName)}). Open HemoMatch to see the contact details they've shared and arrange the donation.</p>`,
    { url, label: 'See their details' }
  );

  return { subject, text, html };
}

// To the donor: the requester confirmed their donation.
function thankYouEmail({ firstName, hospitalName, nextEligibleDate }) {
  const subject = 'Thank you for donating blood';
  const text = [
    `Hi ${firstName},`,
    '',
    `Your donation at ${hospitalName} has been confirmed. Thank you for saving a life!`,
    `You can donate again on ${formatDate(nextEligibleDate)}. We'll email you when that day comes.`,
    `${appUrl()}/donor`,
  ].join('\n');

  const html = layout(
    'Thank you for donating blood',
    `<p style="margin:0;line-height:1.5">Hi ${escapeHtml(firstName)}, your donation at ${escapeHtml(hospitalName)} has been
       confirmed. Thank you for saving a life! You can donate again on <strong>${formatDate(nextEligibleDate)}</strong>,
       and we'll email you when that day comes.</p>`,
    { url: `${appUrl()}/donor`, label: 'Open your dashboard' }
  );

  return { subject, text, html };
}

module.exports = { requestAlertEmail, eligibleAgainEmail, donorAcceptedEmail, thankYouEmail, escapeHtml };
