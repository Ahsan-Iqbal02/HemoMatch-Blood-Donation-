const { body } = require('express-validator');
const { DONOR_MIN_AGE, DONOR_MAX_AGE } = require('../utils/constants');
const { ageOn } = require('../utils/dates');
const {
  field,
  nameRule,
  phoneRule,
  cityRule,
  bloodGroupRule,
  weightRule,
  locationRules,
  shareRules,
  pastDateRule,
} = require('./fieldRules');

// Donor-only rules are skipped when the user registers as a requester.
// (A new chain is needed each time, so this is a function.)
const isDonor = () => body('role').equals('donor');

const registerRules = [
  field('role').isIn(['donor', 'requester']).withMessage('Please choose to donate or to request blood.'),

  nameRule(),
  field('email').trim().toLowerCase().isEmail().withMessage('Please enter a valid email.'),
  phoneRule(),
  field('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),
  cityRule(),

  // ----- Donor-only fields -----
  bloodGroupRule('bloodGroup', isDonor()),

  field('dateOfBirth', isDonor())
    .isISO8601().withMessage('Please enter your date of birth.')
    .bail()
    .custom((value) => {
      const age = ageOn(value);
      if (age < DONOR_MIN_AGE || age > DONOR_MAX_AGE) {
        throw new Error(`Donors must be between ${DONOR_MIN_AGE} and ${DONOR_MAX_AGE} years old.`);
      }
      return true;
    }),

  weightRule(isDonor()),
  ...locationRules('location', isDonor()),

  // Optional (the whole check is skipped when it's empty). Can't be before the donor turned 18.
  pastDateRule('lastDonationDate', 'Last donation date', isDonor())
    .optional({ values: 'falsy' })
    .custom((value, { req }) => {
      if (req.body.dateOfBirth && ageOn(req.body.dateOfBirth, value) < DONOR_MIN_AGE) {
        throw new Error(`Last donation date is before you turned ${DONOR_MIN_AGE}.`);
      }
      return true;
    }),

  ...shareRules(isDonor()),
];

const loginRules = [
  field('email').trim().toLowerCase().isEmail().withMessage('Please enter a valid email.'),
  field('password').notEmpty().withMessage('Password is required.'),
];

module.exports = { registerRules, loginRules };
