const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const {
  donorDashboard,
  requesterDashboard,
  adminDashboard,
} = require('../controllers/dashboardController');

const router = express.Router();

// Each dashboard can only be opened by its own role.
router.get('/donor/dashboard', protect, authorize('donor'), donorDashboard);
router.get('/requester/dashboard', protect, authorize('requester'), requesterDashboard);
router.get('/admin/dashboard', protect, authorize('admin'), adminDashboard);

module.exports = router;
