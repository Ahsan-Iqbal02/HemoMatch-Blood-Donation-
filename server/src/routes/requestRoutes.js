const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { requestLimiter } = require('../middleware/rateLimiters');
const { createRequest, getRequest, renewRequest, fulfillRequest } = require('../controllers/requestController');
const { createRequestRules, requestIdRules, fulfillRules } = require('../validators/requestValidators');

const router = express.Router();

// Posting, viewing, renewing and fulfilling requests is for logged-in requesters only.
router.use(protect, authorize('requester'));

router.post('/', requestLimiter, createRequestRules, validate, createRequest);
router.get('/:id', requestIdRules, validate, getRequest);
router.patch('/:id/renew', requestIdRules, validate, renewRequest);
router.post('/:id/fulfill', fulfillRules, validate, fulfillRequest);

module.exports = router;
