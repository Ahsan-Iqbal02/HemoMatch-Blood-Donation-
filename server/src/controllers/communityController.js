// Things every logged-in user can do outside their own role: report, read announcements.
const Report = require('../models/Report');
const User = require('../models/User');
const BloodRequest = require('../models/BloodRequest');
const Announcement = require('../models/Announcement');
const httpError = require('../utils/httpError');

// POST /api/reports  { targetType: 'user' | 'request', targetId, reason }
async function createReport(req, res) {
  const { targetType, targetId, reason } = req.body;

  const Model = targetType === 'user' ? User : BloodRequest;
  if (!(await Model.exists({ _id: targetId }))) throw httpError(404, 'What you are reporting no longer exists.');
  if (targetType === 'user' && String(targetId) === String(req.user._id)) throw httpError(400, "You can't report yourself.");

  const target = targetType === 'user' ? { targetUser: targetId } : { targetRequest: targetId };
  // One open report per person per target is enough.
  if (await Report.exists({ reporter: req.user._id, status: 'open', ...target })) {
    throw httpError(409, 'You have already reported this. The admin will look into it.');
  }

  const report = await Report.create({ reporter: req.user._id, targetType, reason, ...target });
  res.status(201).json({ report: { _id: report._id, status: report.status } });
}

// GET /api/announcements — the latest announcements (blood drives, camps).
async function listAnnouncements(req, res) {
  const announcements = await Announcement.find().sort({ createdAt: -1 }).limit(20).select('title body createdAt');
  res.json({ announcements });
}

module.exports = { createReport, listAnnouncements };
