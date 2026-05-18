'use strict';

/**
 * routes/authRoutes.js
 * Maps authentication endpoints to their controller handlers.
 *
 * Base path (mounted in app.js): /api/v1/auth
 *
 * Public routes (no JWT required):
 *   POST /api/v1/auth/register
 *   POST /api/v1/auth/login
 *
 * Protected example (requires valid JWT):
 *   GET  /api/v1/auth/me
 */

const { Router } = require('express');
const { register, login, forgotPassword, resetPassword } = require('../controllers/authController');
const authMiddleware = require('../middlewares/authMiddleware');
const UserModel = require('../models/UserModel');

const router = Router();

// ─── Public Routes ────────────────────────────────────────────────────────────

/**
 * @route   POST /api/v1/auth/register
 * @desc    Create a new user account
 * @access  Public
 */
router.post('/register', register);

/**
 * @route   POST /api/v1/auth/login
 * @desc    Authenticate user and return JWT
 * @access  Public
 */
router.post('/login', login);

/**
 * @route   POST /api/v1/auth/forgot-password
 * @desc    Request a password reset link
 * @access  Public
 */
router.post('/forgot-password', forgotPassword);

/**
 * @route   POST /api/v1/auth/reset-password
 * @desc    Reset password using the 6-digit code
 * @access  Public
 */
router.post('/reset-password', resetPassword);

// ─── Protected Routes ─────────────────────────────────────────────────────────

/**
 * @route   GET /api/v1/auth/me
 * @desc    Return profile of the currently authenticated user
 * @access  Private (JWT required)
 */
router.get('/me', authMiddleware, async (req, res, next) => {
    try {
        const user = await UserModel.findById(req.user.sub);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found.' });
        }
        return res.status(200).json({ success: true, data: user });
    } catch (err) {
        next(err);
    }
});

module.exports = router;
