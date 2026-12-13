// Admin-only actions: review requests, manage users, reports, settings, announcements.
const User = require('../models/User');
const DonorProfile = require('../models/DonorProfile');
const BloodRequest = require('../models/BloodRequest');
const Response = require('../models/Response');
const Report = require('../models/Report');
const Settings = require('../models/Settings');
const Announcement = require('../models/Announcement');
const httpError = require('../utils/httpError');
const { emitToUsers } = require('../realtime/socket');
const { EVENTS } = require('../utils/constants');

// Text typed in a search box, made safe to use inside a regular expression.
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ---------- Requests ----------

// GET /api/admin/requests?status=open — newest first. Requests from the same requester for the
// same patient and blood group, still active at the same time, are flagged as possible duplicates.
async function listRequests(req, res) {
  await BloodRequest.expireOld();
  const filter = req.query.status ? { status: req.query.status } : {};
  const requests = await BloodRequest.find(filter).sort({ createdAt: -1 }).limit(200)
    .populate('requester', 'name email isSuspended');

  const activeKey = (r) => `${r.requester?._id}|${r.patientName.toLowerCase()}|${r.bloodGroup}`;
  const activeCounts = {};
  requests.filter((r) => r.status === 'open').forEach((r) => {
    activeCounts[activeKey(r)] = (activeCounts[activeKey(r)] || 0) + 1;
  });

  res.json({
    requests: requests.map((r) => ({
      ...r.toJSON(),
      possibleDuplicate: r.status === 'open' && activeCounts[activeKey(r)] > 1,
    })),
  });
}

// PATCH /api/admin/requests/:id/remove — take down a fake or duplicate request.
async function removeRequest(req, res) {
  const request = await BloodRequest.findOneAndUpdate(
    { _id: req.params.id, status: { $in: ['open', 'expired'] } },
    { status: 'removed' },
    { new: true }
  );
  if (!request) throw httpError(409, 'Only open or expired requests can be removed.');

  // Donors who were alerted or answered see it disappear from their lists.
  const responders = await Response.find({ request: request._id }).select('donor');
  emitToUsers([...request.notifiedDonors, ...responders.map((r) => r.donor)], EVENTS.CLOSED, { requestId: request._id, status: 'removed' });

  res.json({ request });
}

// ---------- Users ----------

// GET /api/admin/users?role=donor&q=ali — newest first, donors with their blood group.
async function listUsers(req, res) {
  const filter = { role: { $ne: 'admin' } };
  if (req.query.role) filter.role = req.query.role;
  if (req.query.q) {
    const pattern = new RegExp(escapeRegex(req.query.q.trim()), 'i');
    filter.$or = [{ name: pattern }, { email: pattern }, { city: pattern }];
  }
  const users = await User.find(filter).sort({ createdAt: -1 }).limit(200);
  const profiles = await DonorProfile.find({ user: { $in: users.map((u) => u._id) } }).select('user bloodGroup');
  const groupOf = new Map(profiles.map((p) => [String(p.user), p.bloodGroup]));

  res.json({ users: users.map((u) => ({ ...u.toJSON(), bloodGroup: groupOf.get(String(u._id)) || null })) });
}

async function findManageableUser(id) {
  const user = await User.findById(id);
  if (!user) throw httpError(404, 'User not found.');
  if (user.role === 'admin') throw httpError(403, 'Admin accounts cannot be changed here.');
  return user;
}

// PATCH /api/admin/users/:id  { isVerified?, isSuspended? }
async function updateUser(req, res) {
  const user = await findManageableUser(req.params.id);
  ['isVerified', 'isSuspended'].forEach((field) => {
    if (typeof req.body[field] === 'boolean') user[field] = req.body[field];
  });
  await user.save();
  res.json({ user });
}

// DELETE /api/admin/users/:id — removes the account, their donor profile and answers;
// their open requests are taken down.
async function deleteUser(req, res) {
  const user = await findManageableUser(req.params.id);
  await Promise.all([
    DonorProfile.deleteOne({ user: user._id }),
    Response.deleteMany({ donor: user._id }),
    BloodRequest.updateMany({ requester: user._id, status: { $in: ['open', 'expired'] } }, { status: 'removed' }),
  ]);
  await user.deleteOne();
  res.json({ deleted: true });
}

// ---------- Reports ----------

// GET /api/admin/reports — open ones first, then newest.
async function listReports(req, res) {
  const reports = await Report.find().sort({ status: 1, createdAt: -1 }).limit(200)
    .populate('reporter', 'name email role')
    .populate('targetUser', 'name email role isSuspended')
    .populate('targetRequest', 'patientName hospitalName bloodGroup status');
  res.json({ reports });
}

// PATCH /api/admin/reports/:id/resolve
async function resolveReport(req, res) {
  const report = await Report.findByIdAndUpdate(
    req.params.id,
    { status: 'resolved', resolvedBy: req.user._id, resolvedAt: new Date() },
    { new: true }
  );
  if (!report) throw httpError(404, 'Report not found.');
  res.json({ report });
}

// ---------- Settings ----------

// PUT /api/admin/settings  { donationGapDays, requestExpiryHours, matchRadiusKm }
// (Reading them is GET /api/settings, open to every logged-in user.)
async function updateSettings(req, res) {
  await Settings.getSettings(); // make sure the document exists
  const { donationGapDays, requestExpiryHours, matchRadiusKm } = req.body;
  const settings = await Settings.findOneAndUpdate(
    { key: 'app' },
    { donationGapDays, requestExpiryHours, matchRadiusKm },
    { new: true, runValidators: true }
  );
  res.json({ settings });
}

// ---------- Announcements ----------

// POST /api/admin/announcements  { title, body }
async function createAnnouncement(req, res) {
  const announcement = await Announcement.create({ title: req.body.title, body: req.body.body, createdBy: req.user._id });
  res.status(201).json({ announcement });
}

// DELETE /api/admin/announcements/:id
async function deleteAnnouncement(req, res) {
  const deleted = await Announcement.findByIdAndDelete(req.params.id);
  if (!deleted) throw httpError(404, 'Announcement not found.');
  res.json({ deleted: true });
}

module.exports = {
  listRequests, removeRequest, listUsers, updateUser, deleteUser,
  listReports, resolveReport, updateSettings, createAnnouncement, deleteAnnouncement,
};
