'use strict';

const express = require('express');
const router = express.Router();
const statsController = require('../controllers/statsController');
const auth = require('../middlewares/authMiddleware');
const role = require('../middlewares/roleMiddleware');

/**
 * BI Dashboard - Full Performance overview
 */
router.get('/performance', auth, role('admin', 'super_admin'), statsController.getPerformanceStats);

/**
 * BI Logs - Paginated trip history
 */
router.get('/history', auth, role('admin', 'super_admin'), statsController.getTripHistory);

/**
 * Management Stats
 */
router.get('/agences/count', auth, role('super_admin'), statsController.getAgenceCount);
router.get('/admins/count', auth, role('super_admin'), statsController.getAdminCount);
router.get('/boitiers/count', auth, role('super_admin'), statsController.getBoitierCount);
router.get('/bus/availability', auth, role('super_admin'), statsController.getBusAvailability);

// Notification panel & AI suggestion (admin+)
router.get('/recent-delays', auth, statsController.getRecentDelays);
router.get('/ai-suggestion', auth, role('admin', 'super_admin'), statsController.getAISuggestion);

module.exports = router;
