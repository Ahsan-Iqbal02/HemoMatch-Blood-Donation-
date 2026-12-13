// Reusable express-validator rules for fields that appear in more than one form.
// Each function returns a validation chain (or an array of chains).
// Pass `when` (e.g. body('role').equals('donor')) to only check the field in that case.
const { body } = require('express-validator');
const { BLOOD_GROUPS, DONOR_MIN_WEIGHT_KG } = require('../utils/constants');
const { today } = require('../utils/dates');

// Starts the rules for one body field. Every field goes through here because
// express-validator's checks pass an EMPTY LIST without looking inside it,
// so { lat: [] } would otherwise sneak past isFloat() and be saved as 0.
function field(name, when) {
  const chain = when ? body(name).if(when) : body(name);
  return chain.not().isArray().withMessage('Invalid value.').bail();
}

const nameRule = (when) =>
  field('name', when).trim().notEmpty().withMessage('Name is required.')
    .isLength({ max: 80 }).withMessage('Name is too long.');

const phoneRule = (when) =>
  field('phone', when).trim().matches(/^\+?[0-9][0-9\s-]{9,14}$/)
    .withMessage('Please enter a valid phone number (e.g. 03001234567).');

const cityRule = (when) =>
  field('city', when).trim().notEmpty().withMessage('City / area is required.')
    .isLength({ max: 100 }).withMessage('City / area is too long.');

const bloodGroupRule = (name = 'bloodGroup', when) =>
  field(name, when).isIn(BLOOD_GROUPS).withMessage('Please choose a valid blood group.');

const weightRule = (when) =>
  field('weight', when).isFloat({ min: DONOR_MIN_WEIGHT_KG, max: 300 })
    .withMessage(`Donors must weigh at least ${DONOR_MIN_WEIGHT_KG} kg.`);

// A map pin sent as { lat, lng } under `name`.
const locationRules = (name, when, message = 'Please pin your location on the map.') => [
  field(`${name}.lat`, when).isFloat({ min: -90, max: 90 }).withMessage(message),
  field(`${name}.lng`, when).isFloat({ min: -180, max: 180 }).withMessage(message),
];

// Which contact details a donor shares. At least one must be true.
// toBoolean(true) turns "true"/true into true and anything else into false.
const shareRules = (when) => [
  field('shareEmail', when).isBoolean().withMessage('shareEmail must be true or false.').toBoolean(true),
  field('sharePhone', when).isBoolean().withMessage('sharePhone must be true or false.').toBoolean(true)
    .custom((sharePhone, { req }) => {
      if (!sharePhone && !req.body.shareEmail) {
        throw new Error('Please share at least one contact method (email or phone).');
      }
      return true;
    }),
];

// A date that is today or earlier, in Pakistan time (e.g. a donation date).
const pastDateRule = (name, label, when) =>
  field(name, when).isISO8601().withMessage(`${label} is not a valid date.`)
    .bail()
    .custom((value) => {
      if (new Date(value) > today()) throw new Error(`${label} cannot be in the future.`);
      return true;
    });

module.exports = {
  field,
  nameRule,
  phoneRule,
  cityRule,
  bloodGroupRule,
  weightRule,
  locationRules,
  shareRules,
  pastDateRule,
};
