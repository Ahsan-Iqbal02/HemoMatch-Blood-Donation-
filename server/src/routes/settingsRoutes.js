const express = require('express');
const { protect } = require('../middleware/auth');
const { getSettings } = require('../controllers/settingsController');

const router = express.Router();

// Any logged-in user can read the settings. (Admin editing comes in Phase 5.)
router.get('/', protect, getSettings);

module.exports = router;
