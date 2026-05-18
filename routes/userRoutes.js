'use strict';

/**
 * routes/userRoutes.js
 * Base: /api/v1/users
 * All routes protected by JWT. Destructive actions require admin/super_admin.
 */

const { Router } = require('express');
const ctrl = require('../controllers/userController');
const auth = require('../middlewares/authMiddleware');
const role = require('../middlewares/roleMiddleware');
const upload = require('../middlewares/uploadMiddleware');

const router = Router();

// All user management routes require a valid JWT
router.use(auth);

// POST   /api/v1/users/me/photo  – upload own profile photo (any authenticated user)
router.post('/me/photo', upload.single('photo'), ctrl.uploadPhoto);

// GET    /api/v1/users          – list all users (admin+)
router.get('/', role('admin', 'super_admin'), ctrl.getAllUsers);

// GET    /api/v1/users/:id      – get one user (admin+)
router.get('/:id', role('admin', 'super_admin'), ctrl.getUserById);

// POST   /api/v1/users          – create user (admin+)
router.post('/', role('admin', 'super_admin'), ctrl.createUser);

// PUT    /api/v1/users/:id      – update user (admin+)
router.put('/:id', role('admin', 'super_admin'), ctrl.updateUser);

// DELETE /api/v1/users/:id      – delete user (super_admin only)
router.delete('/:id', role('super_admin'), ctrl.deleteUser);

// PATCH  /api/v1/users/:id/password – reset password (super_admin only)
router.patch('/:id/password', role('super_admin'), ctrl.resetPassword);

// PATCH  /api/v1/users/:id/status   – activate/deactivate account (super_admin only)
router.patch('/:id/status', role('super_admin'), ctrl.toggleStatus);

// PATCH  /api/v1/users/:id/deactivate - specific endpoint for deactivation (super_admin only)
router.patch('/:id/deactivate', role('super_admin'), ctrl.deactivateUser);

// PATCH  /api/v1/users/:id/role     – change user grade (super_admin only)
router.patch('/:id/role', role('super_admin'), ctrl.updateUserRole);

// ── Whitelist Management (Super Admin only) ──────────────────────────────────
router.get('/admin/whitelist', role('super_admin'), ctrl.getWhitelist);
router.post('/admin/whitelist', role('super_admin'), ctrl.addToWhitelist);
router.delete('/admin/whitelist/:email', role('super_admin'), ctrl.removeFromWhitelist);

module.exports = router;
