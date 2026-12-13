const { param, query } = require('express-validator');
const { REQUEST_STATUSES } = require('../utils/constants');
const { field } = require('./fieldRules');

const idRule = [param('id').isMongoId().withMessage('Invalid id.')];

const listRequestsRules = [
  query('status').optional().isIn(REQUEST_STATUSES).withMessage('Unknown status.'),
];

const listUsersRules = [
  query('role').optional().isIn(['donor', 'requester']).withMessage('Unknown role.'),
  query('q').optional().isString().isLength({ max: 60 }),
];

const updateUserRules = [
  ...idRule,
  field('isVerified').optional().isBoolean().toBoolean(true),
  field('isSuspended').optional().isBoolean().toBoolean(true),
];

const settingsRules = [
  field('donationGapDays').isInt({ min: 1, max: 365 }).withMessage('Donation gap must be 1–365 days.').toInt(),
  field('requestExpiryHours').isInt({ min: 1, max: 720 }).withMessage('Request expiry must be 1–720 hours.').toInt(),
  field('matchRadiusKm').isFloat({ min: 1, max: 100 }).withMessage('Match radius must be 1–100 km.').toFloat(),
];

const announcementRules = [
  field('title').trim().isLength({ min: 3, max: 120 }).withMessage('Title must be 3–120 characters.'),
  field('body').trim().isLength({ min: 3, max: 1000 }).withMessage('Message must be 3–1000 characters.'),
];

const reportRules = [
  field('targetType').isIn(['user', 'request']).withMessage('You can report a user or a request.'),
  field('targetId').isMongoId().withMessage('Invalid id.'),
  field('reason').trim().isLength({ min: 5, max: 500 }).withMessage('Please describe the problem (5–500 characters).'),
];

module.exports = { idRule, listRequestsRules, listUsersRules, updateUserRules, settingsRules, announcementRules, reportRules };
