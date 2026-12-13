const User = require('../models/User');
const DonorProfile = require('../models/DonorProfile');
const BloodRequest = require('../models/BloodRequest');
const Response = require('../models/Response');
const Settings = require('../models/Settings');
const httpError = require('../utils/httpError');
const { eligibilitySummary } = require('../utils/eligibility');
const Report = require('../models/Report');
const { today } = require('../utils/dates');
const { BLOOD_GROUPS } = require('../utils/constants');

// A blood group with fewer available donors than this gets a warning on the admin dashboard.
const LOW_STOCK_THRESHOLD = 3;

// GET /api/donor/dashboard
async function donorDashboard(req, res) {
  const profile = await DonorProfile.findOne({ user: req.user._id });
  if (!profile) throw httpError(404, 'Donor profile not found.');

  res.json({ user: req.user, profile, eligibility: eligibilitySummary(profile) });
}

// GET /api/requester/dashboard — the requester's own blood requests, newest first,
// each with how many donors have accepted it.
async function requesterDashboard(req, res) {
  await BloodRequest.expireOld(); // so expired requests show as "expired"
  const [requests, settings] = await Promise.all([
    BloodRequest.find({ requester: req.user._id }).sort({ createdAt: -1 }),
    Settings.getSettings(),
  ]);

  // Count accepted responses per request in one query
  const counts = await Response.aggregate([
    { $match: { request: { $in: requests.map((r) => r._id) }, status: 'accepted' } },
    { $group: { _id: '$request', count: { $sum: 1 } } },
  ]);
  const acceptedFor = new Map(counts.map((c) => [String(c._id), c.count]));

  res.json({
    user: req.user,
    requests: requests.map((r) => ({ ...r.toJSON(), acceptedCount: acceptedFor.get(String(r._id)) || 0 })),
    requestExpiryHours: settings.requestExpiryHours,
  });
}

// GET /api/admin/dashboard — totals, donors per blood group (all vs. available right now),
// donors per area, and a warning for blood groups with very few available donors.
async function adminDashboard(req, res) {
  await BloodRequest.expireOld();
  // "Available now" = switch ON and past the waiting period (the same rule as matching)
  const availableNow = {
    $and: ['$isAvailable', { $lte: [{ $ifNull: ['$nextEligibleDate', new Date(0)] }, today()] }],
  };

  const [donors, requesters, activeRequests, fulfilledRequests, openReports, byGroup, byCity] = await Promise.all([
    User.countDocuments({ role: 'donor' }),
    User.countDocuments({ role: 'requester' }),
    BloodRequest.countDocuments({ status: 'open' }),
    BloodRequest.countDocuments({ status: 'fulfilled' }),
    Report.countDocuments({ status: 'open' }),
    DonorProfile.aggregate([
      { $group: { _id: '$bloodGroup', total: { $sum: 1 }, available: { $sum: { $cond: [availableNow, 1, 0] } } } },
    ]),
    User.aggregate([
      { $match: { role: 'donor' } },
      { $group: { _id: { $toLower: '$city' }, city: { $first: '$city' }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]),
  ]);

  // Make sure every blood group appears, even with 0 donors.
  const donorsByBloodGroup = Object.fromEntries(BLOOD_GROUPS.map((g) => [g, { total: 0, available: 0 }]));
  byGroup.forEach((row) => { donorsByBloodGroup[row._id] = { total: row.total, available: row.available }; });
  const lowStock = BLOOD_GROUPS.filter((g) => donorsByBloodGroup[g].available < LOW_STOCK_THRESHOLD);

  res.json({
    counts: { donors, requesters, activeRequests, fulfilledRequests, openReports },
    donorsByBloodGroup,
    donorsByArea: byCity.map((row) => ({ city: row.city, count: row.count })),
    lowStock,
    lowStockThreshold: LOW_STOCK_THRESHOLD,
  });
}

module.exports = { donorDashboard, requesterDashboard, adminDashboard };
