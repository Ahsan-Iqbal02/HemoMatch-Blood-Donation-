// The matching engine (HEMOMATCH_SPEC.md → Smart matching).
// A donor matches a request when they pass all three checks:
//   1. Compatible blood group
//   2. Eligible: availability switched ON and past nextEligibleDate
//   3. Nearby: within the admin's match radius, nearest first
//
// Privacy: donors are matched by their AREA (areaLocation, a ~1 km grid point — see
// DonorProfile.js), never their exact pin. Whatever a requester learns (who matched, how far)
// can therefore never narrow a donor's home down to less than ~1 km.
const DonorProfile = require('../models/DonorProfile');
const BloodRequest = require('../models/BloodRequest');
const { CAN_RECEIVE_FROM, canDonateTo } = require('../utils/bloodCompatibility');
const { today } = require('../utils/dates');
const { distanceKm } = require('../utils/geo');

const METRES_PER_KM = 1000;

// A plain GeoJSON point from a Mongoose one ($geoNear needs a plain object).
const toPlainPoint = (point) => ({ type: 'Point', coordinates: [...point.coordinates] });

// One decimal, e.g. 2.4 km — for a donor's OWN view (hospitals are public places).
const oneDecimal = (km) => Math.round(km * 10) / 10;

// Checks 1 and 2 as a MongoDB filter on DonorProfile (check 3, distance, is done by $geoNear).
function compatibleAndEligible(patientBloodGroup) {
  return {
    bloodGroup: { $in: CAN_RECEIVE_FROM[patientBloodGroup] }, // 1. compatible
    isAvailable: true, // 2. eligible: switch ON…
    $or: [{ nextEligibleDate: null }, { nextEligibleDate: { $lte: today() } }], // …and past the gap
  };
}

// Check 3 as the first pipeline stage. $geoNear is the aggregation version of $near: it uses
// the 2dsphere index on areaLocation, keeps donors within the radius, sorts them nearest first
// and writes each distance (in metres) to `distanceMetres`. It must be the first stage.
function nearHospital(request, radiusKm, query) {
  return {
    $geoNear: {
      near: toPlainPoint(request.hospitalLocation),
      key: 'areaLocation',
      distanceField: 'distanceMetres',
      maxDistance: radiusKm * METRES_PER_KM,
      spherical: true,
      query,
    },
  };
}

/**
 * Donors who can give blood for this request, nearest first.
 * Returns [{ userId, firstName, email, bloodGroup, distanceKm, approxKm }]:
 *   - distanceKm: exact, for the DONOR's own alert ("2.4 km from you")
 *   - approxKm:   whole km from their area — the only distance a requester may see
 * The email is for sending alerts only — never send it to the frontend from here.
 */
async function findMatchingDonors(request, radiusKm, limit) {
  const rows = await DonorProfile.aggregate([
    nearHospital(request, radiusKm, compatibleAndEligible(request.bloodGroup)), // checks 1, 2, 3
    // Join the user account (name, email) and drop suspended or deleted accounts BEFORE taking
    // the nearest `limit`, so they can't use up places meant for real matches.
    { $lookup: { from: 'users', localField: 'user', foreignField: '_id', as: 'account' } },
    { $unwind: '$account' },
    { $match: { 'account.isSuspended': false } },
    { $limit: limit },
  ]);

  return rows.map((row) => ({
    userId: row.account._id,
    firstName: row.account.name.split(' ')[0],
    email: row.account.email,
    bloodGroup: row.bloodGroup,
    distanceKm: oneDecimal(distanceKm(request.hospitalLocation, row.location)),
    approxKm: Math.round(row.distanceMetres / METRES_PER_KM),
  }));
}

/**
 * The other direction: open requests near this donor that their blood can help, nearest first.
 * Uses the donor's exact pin (this is their own view). Requests from suspended requesters are
 * left out. Only what a donor may see before accepting: no requester, patient's first name only.
 */
async function findMatchingRequests(profile, radiusKm, limit) {
  const rows = await BloodRequest.aggregate([
    {
      $geoNear: {
        near: toPlainPoint(profile.location),
        key: 'hospitalLocation',
        distanceField: 'distanceMetres',
        maxDistance: radiusKm * METRES_PER_KM,
        spherical: true,
        query: {
          status: 'open',
          expiresAt: { $gt: new Date() },
          bloodGroup: { $in: canDonateTo(profile.bloodGroup) },
        },
      },
    },
    { $lookup: { from: 'users', localField: 'requester', foreignField: '_id', as: 'owner' } },
    { $unwind: '$owner' },
    { $match: { 'owner.isSuspended': false } },
    { $limit: limit },
  ]);

  return rows.map((row) => ({
    _id: row._id,
    patientFirstName: row.patientName.split(' ')[0],
    bloodGroup: row.bloodGroup,
    units: row.units,
    urgency: row.urgency,
    neededBy: row.neededBy,
    hospitalName: row.hospitalName,
    hospitalLocation: row.hospitalLocation,
    notes: row.notes,
    expiresAt: row.expiresAt,
    distanceKm: oneDecimal(row.distanceMetres / METRES_PER_KM),
  }));
}

/**
 * Does this ONE donor match this request right now (all three checks, by their area)?
 * Returns the approximate distance in km (what a requester may see), or null if not a match.
 * Used before a donor answers a request.
 */
async function matchDistanceKm(profile, request, radiusKm) {
  const [row] = await DonorProfile.aggregate([
    nearHospital(request, radiusKm, { _id: profile._id, ...compatibleAndEligible(request.bloodGroup) }),
  ]);
  return row ? row.distanceMetres / METRES_PER_KM : null;
}

module.exports = { findMatchingDonors, findMatchingRequests, matchDistanceKm };
