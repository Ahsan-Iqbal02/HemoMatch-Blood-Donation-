// What a REQUESTER may see about the donors of one of their requests.
// This is the only place that decides when contact details are shared.
const User = require('../models/User');
const DonorProfile = require('../models/DonorProfile');
const { distanceKm, toAreaPoint } = require('../utils/geo');

const firstName = (name) => name.split(' ')[0];

// Order in the list: accepted first, then donors who haven't answered, then declined.
const ORDER = { accepted: 0, pending: 1, declined: 2 };

// How far the hospital is from the donor's AREA (~1 km grid point), never their exact pin,
// so nothing a requester sees can locate a donor's home more precisely than ~1 km.
function areaDistanceKm(request, profile) {
  return distanceKm(request.hospitalLocation, toAreaPoint(profile.location));
}

/**
 * One donor, as the requester sees them.
 * Contact details appear ONLY after the donor accepted — and only the ones they chose to share.
 */
function donorForRequester({ user, profile, response, request, donated = false }) {
  const status = response ? response.status : 'pending';
  const accepted = status === 'accepted';
  return {
    donorId: user._id,
    firstName: firstName(user.name),
    bloodGroup: profile.bloodGroup,
    approxKm: Math.round(areaDistanceKm(request, profile)), // whole km from the donor's area (0 = "under 1 km")
    status, // 'accepted' | 'pending' | 'declined'
    respondedAt: response ? response.respondedAt : null,
    donated,
    contact: accepted
      ? { ...(profile.shareEmail && { email: user.email }), ...(profile.sharePhone && { phone: user.phone }) }
      : null,
  };
}

/**
 * The full donor list for a request: everyone who responded, plus everyone who currently
 * matches it (matches = output of findMatchingDonors, only for open requests).
 * responses = Response documents; donatedIds = donors confirmed as having donated.
 */
async function buildDonorList(request, { matches, responses, donatedIds }) {
  const matchById = new Map(matches.map((m) => [String(m.userId), m]));
  const responseById = new Map(responses.map((r) => [String(r.donor), r]));
  const ids = [...new Set([...responseById.keys(), ...matchById.keys()])];

  const [users, profiles] = await Promise.all([
    User.find({ _id: { $in: ids }, isSuspended: false }),
    DonorProfile.find({ user: { $in: ids } }),
  ]);
  const profileById = new Map(profiles.map((p) => [String(p.user), p]));
  const donated = new Set(donatedIds.map(String));

  const list = users
    .filter((user) => profileById.has(String(user._id)))
    .map((user) => {
      const id = String(user._id);
      return donorForRequester({
        user,
        profile: profileById.get(id),
        response: responseById.get(id),
        request,
        donated: donated.has(id),
      });
    });

  return list.sort((a, b) => ORDER[a.status] - ORDER[b.status] || a.approxKm - b.approxKm);
}

module.exports = { donorForRequester, buildDonorList };
