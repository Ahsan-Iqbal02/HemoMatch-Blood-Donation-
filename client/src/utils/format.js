// Small helpers for showing names, dates and counts.

export function firstName(fullName) {
  return fullName.split(' ')[0];
}

// "A-" → "A negative" (what screen readers should say)
export function spokenBloodGroup(group) {
  return group.replace('+', ' positive').replace('-', ' negative');
}

// "A-" → "A−" (a real minus sign looks better in big display type)
export function displayBloodGroup(group) {
  return group.replace('-', '−');
}

// 2.4 → "2.4 km"
export function formatKm(km) {
  return `${km} km`;
}

// Approximate distance to a donor (whole km from the server): 0 → "under 1 km", 3 → "about 3 km"
export function formatApproxKm(km) {
  return km === 0 ? 'under 1 km' : `about ${km} km`;
}

// pluralize(1, 'day') → "1 day", pluralize(3, 'day') → "3 days"
export function pluralize(count, word) {
  return `${count} ${count === 1 ? word : `${word}s`}`;
}

// For date-only values (date of birth, donation date, "needed by").
// They are stored as midnight UTC, so we format them in UTC to show the same day everywhere.
export function formatDate(date) {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

// For moments in time (when something was posted or expires), in the user's own time zone.
export function formatDateTime(date) {
  return new Date(date).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

// How long until a moment: "1d 23h", "5h 10m", "12m".
export function timeUntil(date) {
  const ms = new Date(date) - Date.now();
  if (ms <= 60 * 1000) return 'less than a minute';
  const totalMinutes = Math.floor(ms / (60 * 1000));
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

// "yyyy-mm-dd" in the user's LOCAL time zone, for <input type="date"> values and limits.
// (toISOString() would give the UTC date, which is yesterday in Pakistan before 5 am.)
export function inputDate(daysFromToday = 0) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  return d.toLocaleDateString('en-CA'); // en-CA formats as yyyy-mm-dd
}

export function inputDateYearsAgo(years) {
  const d = new Date();
  d.setFullYear(d.getFullYear() - years);
  return d.toLocaleDateString('en-CA');
}
