const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const admin = require('../controllers/adminController');
const rules = require('../validators/adminValidators');

const router = express.Router();

// Everything here is for the admin only. (The dashboard itself is GET /api/admin/dashboard.)
router.use(protect, authorize('admin'));

router.get('/requests', rules.listRequestsRules, validate, admin.listRequests);
router.patch('/requests/:id/remove', rules.idRule, validate, admin.removeRequest);

router.get('/users', rules.listUsersRules, validate, admin.listUsers);
router.patch('/users/:id', rules.updateUserRules, validate, admin.updateUser);
router.delete('/users/:id', rules.idRule, validate, admin.deleteUser);

router.get('/reports', admin.listReports);
router.patch('/reports/:id/resolve', rules.idRule, validate, admin.resolveReport);

router.put('/settings', rules.settingsRules, validate, admin.updateSettings);

router.post('/announcements', rules.announcementRules, validate, admin.createAnnouncement);
router.delete('/announcements/:id', rules.idRule, validate, admin.deleteAnnouncement);

module.exports = router;
