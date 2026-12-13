const BloodRequest = require('../models/BloodRequest');
const Response = require('../models/Response');
const Donation = require('../models/Donation');
const Settings = require('../models/Settings');
const User = require('../models/User');
const httpError = require('../utils/httpError');
const { toPoint } = require('../utils/geo');
const { addHours, today } = require('../utils/dates');
const { RENEWABLE_STATUSES, FULFILLABLE_STATUSES, MAX_DONORS_NOTIFIED } = require('../utils/constants');
const { findMatchingDonors } = require('../services/matching');
const { notifyMatchedDonors, notifyFulfilled } = require('../services/notifications');
const { buildDonorList } = require('../services/requestView');
const { recordDonation } = require('../services/donations');

// Alerting donors must never make posting fail: the request is saved either way.
async function tryNotify(request) {
  try {
    return await notifyMatchedDonors(request);
  } catch (err) {
    console.error('Matching/notifying failed for request', String(request._id), err.message);
    return { matchedCount: null, newlyNotified: 0 };
  }
}

// POST /api/requests — goes live immediately (no admin approval: blood is urgent),
// then compatible, eligible donors nearby are emailed.
async function createRequest(req, res) {
  const { patientName, bloodGroup, units, hospitalName, hospitalLocation, urgency, neededBy, notes } = req.body;
  const { requestExpiryHours } = await Settings.getSettings();

  const request = await BloodRequest.create({
    requester: req.user._id,
    patientName,
    bloodGroup,
    units,
    hospitalName,
    hospitalLocation: toPoint(hospitalLocation),
    urgency,
    neededBy,
    notes,
    expiresAt: addHours(new Date(), requestExpiryHours),
  });

  const { matchedCount } = await tryNotify(request);
  res.status(201).json({ request, matchedCount });
}

// GET /api/requests/:id — the requester's own request with its donors:
// everyone who answered, plus (while it's open) everyone who currently matches.
// Donors show first name, blood group and approximate distance; contact details only once
// they've accepted (see services/requestView.js).
async function getRequest(req, res) {
  await BloodRequest.expireOld();
  const request = await BloodRequest.findOne({ _id: req.params.id, requester: req.user._id });
  if (!request) throw httpError(404, 'Request not found.');

  const { matchRadiusKm, requestExpiryHours } = await Settings.getSettings();
  const [matches, responses, donations] = await Promise.all([
    request.status === 'open' ? findMatchingDonors(request, matchRadiusKm, MAX_DONORS_NOTIFIED) : [],
    Response.find({ request: request._id }),
    Donation.find({ request: request._id }).select('donor'),
  ]);
  const donors = await buildDonorList(request, { matches, responses, donatedIds: donations.map((d) => d.donor) });

  res.json({ request, radiusKm: matchRadiusKm, requestExpiryHours, donors });
}

// PATCH /api/requests/:id/renew — keeps a request live for another `requestExpiryHours`.
async function renewRequest(req, res) {
  const { requestExpiryHours } = await Settings.getSettings();
  const mine = { _id: req.params.id, requester: req.user._id }; // only the requester who posted it

  // Check and update in ONE database operation, so nothing (like expireOld) can change
  // the request between our check and our write.
  const request = await BloodRequest.findOneAndUpdate(
    { ...mine, status: { $in: RENEWABLE_STATUSES } },
    { status: 'open', expiresAt: addHours(new Date(), requestExpiryHours) },
    { new: true }
  );

  if (request) {
    // Alert donors who match now but weren't emailed before (e.g. they just became available).
    const { newlyNotified } = await tryNotify(request);
    return res.json({ request, newlyNotified });
  }

  // Nothing was updated: find out why, to send the right message.
  const existing = await BloodRequest.findOne(mine);
  if (!existing) throw httpError(404, 'Request not found.');
  throw httpError(409, `A ${existing.status} request can't be renewed.`);
}

// POST /api/requests/:id/fulfill  { donorIds: [...], date? }
// The requester got the blood: close the request and record a donation for each donor who
// actually donated (rule 1 then locks each of those donors for the waiting period).
// donorIds may be empty (e.g. the blood came from somewhere else).
async function fulfillRequest(req, res) {
  const donorIds = [...new Set(req.body.donorIds.map(String))];
  const date = req.body.date ? new Date(req.body.date) : today();
  const mine = { _id: req.params.id, requester: req.user._id };

  const request = await BloodRequest.findOne(mine);
  if (!request) throw httpError(404, 'Request not found.');
  if (!FULFILLABLE_STATUSES.includes(request.status)) {
    throw httpError(409, `A ${request.status} request can't be marked as fulfilled.`);
  }

  // Only donors who accepted this request can be confirmed.
  const accepted = await Response.find({ request: request._id, status: 'accepted', donor: { $in: donorIds } });
  if (accepted.length !== donorIds.length) {
    throw httpError(400, 'You can only confirm donors who accepted this request.');
  }

  // Close it in ONE operation (only if it's still open/expired), so it can't be fulfilled twice.
  const closed = await BloodRequest.findOneAndUpdate(
    { ...mine, status: { $in: FULFILLABLE_STATUSES } },
    { status: 'fulfilled', fulfilledAt: new Date() },
    { new: true }
  );
  if (!closed) throw httpError(409, 'This request was just changed. Please refresh and try again.');

  // Record each donation (one after another; a failure for one donor doesn't stop the others).
  const { donationGapDays } = await Settings.getSettings();
  const confirmed = [];
  for (const donorId of donorIds) {
    try {
      const { profile } = await recordDonation({
        donorId,
        date,
        hospitalName: closed.hospitalName,
        requestId: closed._id,
        confirmedBy: req.user._id,
        gapDays: donationGapDays,
      });
      const user = await User.findById(donorId);
      if (user) confirmed.push({ user, profile });
    } catch (err) {
      console.error(`Recording donation for donor ${donorId} failed:`, err.message);
    }
  }

  // Everyone who was alerted or answered sees the request close.
  const responders = await Response.find({ request: closed._id }).select('donor');
  const alertedIds = [...new Set([...closed.notifiedDonors, ...responders.map((r) => r.donor)].map(String))];
  notifyFulfilled(closed, confirmed, alertedIds);

  res.json({ request: closed, confirmedCount: confirmed.length });
}

module.exports = { createRequest, getRequest, renewRequest, fulfillRequest };
