const DonorProfile = require('../models/DonorProfile');
const Donation = require('../models/Donation');
const BloodRequest = require('../models/BloodRequest');
const Response = require('../models/Response');
const Settings = require('../models/Settings');
const httpError = require('../utils/httpError');
const { toPoint } = require('../utils/geo');
const { ageOn, formatDate, daysUntil } = require('../utils/dates');
const { eligibilitySummary, isPastNextEligibleDate } = require('../utils/eligibility');
const { DONOR_MIN_AGE, MAX_REQUESTS_SHOWN } = require('../utils/constants');
const { findMatchingRequests, matchDistanceKm } = require('../services/matching');
const { recordDonation } = require('../services/donations');
const { donorForRequester } = require('../services/requestView');
const { notifyResponse } = require('../services/notifications');

async function findProfile(userId) {
  const profile = await DonorProfile.findOne({ user: userId });
  if (!profile) throw httpError(404, 'Donor profile not found.');
  return profile;
}

// Everything the profile page needs about the donor's status.
function profilePayload(profile) {
  return { profile, eligibility: eligibilitySummary(profile) };
}

// GET /api/donor/profile
async function getProfile(req, res) {
  const profile = await findProfile(req.user._id);
  const [donations, settings] = await Promise.all([
    Donation.find({ donor: req.user._id }).sort({ date: -1 }).limit(100),
    Settings.getSettings(),
  ]);

  res.json({
    user: req.user,
    ...profilePayload(profile),
    donations,
    donationGapDays: settings.donationGapDays,
  });
}

// PUT /api/donor/profile
async function updateProfile(req, res) {
  const { name, phone, city, weight, location, shareEmail, sharePhone } = req.body;
  const profile = await findProfile(req.user._id);

  req.user.set({ name, phone, city });
  profile.set({ weight, location: toPoint(location), shareEmail, sharePhone });

  // Check BOTH documents before saving EITHER, so a bad value never leaves a half-saved profile.
  await Promise.all([req.user.validate(), profile.validate()]);
  await req.user.save();
  await profile.save();

  res.json({ user: req.user, ...profilePayload(profile) });
}

// PATCH /api/donor/availability  { isAvailable: true | false }
async function setAvailability(req, res) {
  const { isAvailable } = req.body;
  const profile = await findProfile(req.user._id);

  // Rules 2 & 3: switching ON is only allowed once nextEligibleDate has passed.
  // Switching OFF is always allowed (rule 4). The frontend disables the toggle too,
  // but the server must enforce the rule itself.
  if (isAvailable && !isPastNextEligibleDate(profile.nextEligibleDate)) {
    const days = daysUntil(profile.nextEligibleDate);
    throw httpError(
      409,
      `You can donate again on ${formatDate(profile.nextEligibleDate)} (${days} ${days === 1 ? 'day' : 'days'} left).`
    );
  }

  profile.isAvailable = isAvailable;
  await profile.save();
  res.json(profilePayload(profile));
}

// POST /api/donor/donations  { date, hospitalName } — the donor logs a donation themselves.
async function logDonation(req, res) {
  const date = new Date(req.body.date);
  const current = await findProfile(req.user._id);

  if (ageOn(current.dateOfBirth, date) < DONOR_MIN_AGE) {
    throw httpError(400, `That date is before you turned ${DONOR_MIN_AGE}.`);
  }

  const { donationGapDays } = await Settings.getSettings();
  const { donation, profile } = await recordDonation({
    donorId: req.user._id,
    date,
    hospitalName: req.body.hospitalName,
    confirmedBy: req.user._id,
    gapDays: donationGapDays,
  });

  res.status(201).json({ donation, ...profilePayload(profile) });
}

// GET /api/donor/matches — open requests near this donor that their blood can help,
// each with the donor's own answer so far ('accepted' | 'declined' | null).
// Rule 5: a donor who is unavailable or inside the waiting period gets no matches.
async function getMatches(req, res) {
  const profile = await findProfile(req.user._id);
  const eligibility = eligibilitySummary(profile);
  const { matchRadiusKm } = await Settings.getSettings();

  const requests = eligibility.visibleInMatching
    ? await findMatchingRequests(profile, matchRadiusKm, MAX_REQUESTS_SHOWN)
    : [];

  const responses = await Response.find({ donor: req.user._id, request: { $in: requests.map((r) => r._id) } });
  const answerFor = new Map(responses.map((r) => [String(r.request), r.status]));

  res.json({
    eligible: eligibility.visibleInMatching,
    radiusKm: matchRadiusKm,
    location: profile.location, // the donor's own pin, to centre their map
    requests: requests.map((r) => ({ ...r, myResponse: answerFor.get(String(r._id)) || null })),
  });
}

// PUT /api/donor/requests/:id/response  { status: 'accepted' | 'declined' }
// A donor answers a request (and can change their mind while it's open).
async function respondToRequest(req, res) {
  const { status } = req.body;
  const request = await BloodRequest.findById(req.params.id);
  if (!request) throw httpError(404, 'Request not found.');
  if (request.status !== 'open' || request.expiresAt <= new Date()) {
    throw httpError(409, 'This request is no longer open.');
  }

  const profile = await findProfile(req.user._id);
  const existing = await Response.findOne({ request: request._id, donor: req.user._id });
  const { matchRadiusKm } = await Settings.getSettings();
  const km = await matchDistanceKm(profile, request, matchRadiusKm);

  // To accept (or to answer for the first time) the donor must really match RIGHT NOW:
  // compatible, available and past the waiting period, and within the radius.
  // Withdrawing an earlier "accept" is always allowed.
  const withdrawing = status === 'declined' && existing;
  if (km === null && !withdrawing) {
    throw httpError(409, "You can't answer this request right now: you're not a match (blood group, availability or distance).");
  }

  const response = await Response.findOneAndUpdate(
    { request: request._id, donor: req.user._id },
    { status, respondedAt: new Date() },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  // Tell the requester straight away (with contact details only if accepted).
  const donorView = donorForRequester({ user: req.user, profile, response, request });
  await notifyResponse(request, donorView);

  res.json({ requestId: request._id, myResponse: response.status, respondedAt: response.respondedAt });
}

module.exports = { getProfile, updateProfile, setAvailability, logDonation, getMatches, respondToRequest };
