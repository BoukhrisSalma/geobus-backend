'use strict';

const { Router } = require('express');
const ctrl = require('../controllers/userController');
const auth = require('../middlewares/authMiddleware');
const upload = require('../middlewares/uploadMiddleware'); // Multer middleware

const router = Router();

// All profile routes require a valid JWT
router.use(auth);

/**
 * @route   GET /api/v1/profile
 * @desc    Get the currently authenticated user's profile
 * @access  Private
 */
router.get('/', ctrl.getProfile);

/**
 * @route   PUT /api/v1/profile
 * @desc    Update profile info (nom, prenom, telephone)
 * @access  Private
 */
router.put('/', ctrl.updateProfile);

/**
 * @route   PUT /api/v1/profile/photo
 * @desc    Update profile photo
 * @access  Private
 */
router.put('/photo', upload.single('photo'), ctrl.updateProfilePhoto);

module.exports = router;
