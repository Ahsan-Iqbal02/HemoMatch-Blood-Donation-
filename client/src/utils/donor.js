// Donor helpers shared by the dashboard and the profile page.

// One word for the donor's state, used with <StatusBadge status={...} />:
//   waiting     = inside the 6-month gap after a donation (toggle locked)
//   unavailable = toggle switched off by the donor
//   available   = shows up in matching
export function donorStatus(profile, eligibility) {
  if (!eligibility.eligibleByDate) return 'waiting';
  if (!profile.isAvailable) return 'unavailable';
  return 'available';
}

// Age in whole years.
export function ageFromDob(dateOfBirth) {
  const dob = new Date(dateOfBirth);
  const today = new Date();
  let age = today.getFullYear() - dob.getUTCFullYear();
  const birthdayNotYet =
    today.getMonth() < dob.getUTCMonth() ||
    (today.getMonth() === dob.getUTCMonth() && today.getDate() < dob.getUTCDate());
  if (birthdayNotYet) age -= 1;
  return age;
}

// GeoJSON [lng, lat] from the server → { lat, lng } for the map picker.
export function pointToLatLng(point) {
  return { lat: point.coordinates[1], lng: point.coordinates[0] };
}
