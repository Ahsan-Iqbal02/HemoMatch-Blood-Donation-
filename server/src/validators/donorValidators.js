const { param } = require('express-validator');
const { RESPONSE_STATUSES } = require('../utils/constants');
const {
  field,
  nameRule,
  phoneRule,
  cityRule,
  weightRule,
  locationRules,
  shareRules,
  pastDateRule,
} = require('./fieldRules');

// PUT /api/donor/profile — the whole editable profile is sent each time.
// (Email, blood group and date of birth can't be changed here.)
const updateProfileRules = [
  nameRule(),
  phoneRule(),
  cityRule(),
  weightRule(),
  ...locationRules('location'),
  ...shareRules(),
];

// PATCH /api/donor/availability
const availabilityRules = [
  field('isAvailable').isBoolean().withMessage('isAvailable must be true or false.').toBoolean(true),
];

// POST /api/donor/donations
const logDonationRules = [
  pastDateRule('date', 'Donation date'),
  field('hospitalName').trim().notEmpty().withMessage('Hospital name is required.')
    .isLength({ max: 120 }).withMessage('Hospital name is too long.'),
];

// PUT /api/donor/requests/:id/response  { status }
const respondRules = [
  param('id').isMongoId().withMessage('Invalid request id.'),
  field('status').isIn(RESPONSE_STATUSES).withMessage('status must be "accepted" or "declined".'),
];

module.exports = { updateProfileRules, availabilityRules, logDonationRules, respondRules };
