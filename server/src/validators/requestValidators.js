const { body, param } = require('express-validator');
const { URGENCY_LEVELS, MAX_UNITS, MAX_NOTES_LENGTH, MAX_NEEDED_BY_DAYS, MAX_CONFIRMED_DONORS } = require('../utils/constants');
const { addDays, today } = require('../utils/dates');
const { field, bloodGroupRule, locationRules, pastDateRule } = require('./fieldRules');

// POST /api/requests
const createRequestRules = [
  field('patientName').trim().notEmpty().withMessage("Patient's name is required.")
    .isLength({ max: 80 }).withMessage("Patient's name is too long."),
  bloodGroupRule('bloodGroup'),
  field('units').isInt({ min: 1, max: MAX_UNITS }).withMessage(`Units must be a whole number from 1 to ${MAX_UNITS}.`)
    .toInt(),
  field('hospitalName').trim().notEmpty().withMessage('Hospital name is required.')
    .isLength({ max: 120 }).withMessage('Hospital name is too long.'),
  ...locationRules('hospitalLocation', undefined, 'Please pin the hospital on the map.'),
  field('urgency').isIn(URGENCY_LEVELS).withMessage('Please choose how urgent the request is.'),

  // Between today and MAX_NEEDED_BY_DAYS from today (calendar days in Pakistan time).
  field('neededBy').isISO8601().withMessage('Please enter the date the blood is needed by.')
    .bail()
    .custom((value) => {
      const neededBy = new Date(value);
      if (neededBy < today()) throw new Error('The "needed by" date cannot be in the past.');
      if (neededBy > addDays(today(), MAX_NEEDED_BY_DAYS)) {
        throw new Error(`The "needed by" date must be within the next ${MAX_NEEDED_BY_DAYS} days.`);
      }
      return true;
    }),

  field('notes').optional({ values: 'falsy' }).trim()
    .isLength({ max: MAX_NOTES_LENGTH }).withMessage(`Notes can be at most ${MAX_NOTES_LENGTH} characters.`),
];

// PATCH /api/requests/:id/renew  and  GET /api/requests/:id
const requestIdRules = [param('id').isMongoId().withMessage('Invalid request id.')];

// POST /api/requests/:id/fulfill  { donorIds: [...], date? }
const fulfillRules = [
  ...requestIdRules,
  // (body() not field(): this one IS meant to be a list)
  body('donorIds').isArray({ max: MAX_CONFIRMED_DONORS })
    .withMessage(`donorIds must be a list of at most ${MAX_CONFIRMED_DONORS} donors.`),
  body('donorIds.*').isMongoId().withMessage('Invalid donor id.'),
  pastDateRule('date', 'Donation date').optional({ values: 'falsy' }),
];

module.exports = { createRequestRules, requestIdRules, fulfillRules };
