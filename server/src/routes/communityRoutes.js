const express = require('express');
const rateLimit = require('express-rate-limit');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createReport, listAnnouncements } = require('../controllers/communityController');
const { reportRules } = require('../validators/adminValidators');

const router = express.Router();

// At most 20 reports an hour per account, to stop spam.
const reportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  keyGenerator: (req) => req.user._id.toString(),
  message: { message: 'You have sent too many reports. Please try again later.' },
});

router.post('/reports', protect, authorize('donor', 'requester'), reportLimiter, reportRules, validate, createReport);
router.get('/announcements', protect, listAnnouncements);

module.exports = router;
