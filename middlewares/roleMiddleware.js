'use strict';

/**
 * middlewares/roleMiddleware.js
 * Role-Based Access Control (RBAC) middleware factory.
 *
 * Usage:
 *   router.get('/admin-only', authMiddleware, requireRole('admin', 'super_admin'), handler);
 *
 * Must be placed AFTER authMiddleware so that req.user is already populated.
 */

/**
 * @param {...string} allowedRoles – One or more roles permitted to access the route.
 * @returns {import('express').RequestHandler}
 */
const requireRole = (...allowedRoles) => {
    return (req, res, next) => {
        // Guard: authMiddleware must run first
        if (!req.user || !req.user.role) {
            return res.status(403).json({
                success: false,
                message: 'Forbidden. Insufficient permissions.',
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'Forbidden. You do not have permission to access this resource.',
            });
        }

        next();
    };
};

module.exports = requireRole;
