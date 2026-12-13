const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  getProfile,
  updateProfile,
  setAvailability,
  logDonation,
  getMatches,
  respondToRequest,
} = require('../controllers/donorController');
const { updateProfileRules, availabilityRules, logDonationRules, respondRules } = require('../validators/donorValidators');

const router = express.Router();

// Every route here is for logged-in donors only.
router.use(protect, authorize('donor'));

router.get('/profile', getProfile);
router.put('/profile', updateProfileRules, validate, updateProfile);
router.patch('/availability', availabilityRules, validate, setAvailability);
router.post('/donations', logDonationRules, validate, logDonation);
router.get('/matches', getMatches);
router.put('/requests/:id/response', respondRules, validate, respondToRequest);

module.exports = router;
