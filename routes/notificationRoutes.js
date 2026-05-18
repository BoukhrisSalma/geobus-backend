'use strict';

const { Router } = require('express');
const ctrl = require('../controllers/notificationController');
const auth = require('../middlewares/authMiddleware');

const router = Router();

// Protect all notification routes
router.use(auth);

/**
 * @route   GET /api/v1/notifications
 * @desc    Get all notifications for the user
 * @access  Private (JWT required)
 */
router.get('/', ctrl.getNotifications);

module.exports = router;
