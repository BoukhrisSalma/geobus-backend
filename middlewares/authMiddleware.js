'use strict';

/**
 * middlewares/authMiddleware.js
 * JWT verification middleware.
 *
 * Expects the token in the Authorization header as a Bearer token:
 *   Authorization: Bearer <token>
 *
 * On success, attaches `req.user = { sub, role, iat, exp }` for downstream use.
 * On failure, responds with 401 – never reveals WHY verification failed to clients.
 */

const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
    // ── Extract token ───────────────────────────────────────────────────────────
    const authHeader = req.headers['authorization'];

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            success: false,
            message: 'Access denied. No token provided.',
        });
    }

    const token = authHeader.split(' ')[1];

    // ── Verify token ────────────────────────────────────────────────────────────
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ['HS256'], // Explicitly whitelist the algorithm (prevents "alg: none" attacks)
        });

        // Attach decoded payload to request for use in subsequent middleware/controllers
        req.user = decoded;
        next();

    } catch (err) {
        // Do NOT leak error specifics (e.g., "jwt expired" vs "invalid signature")
        return res.status(401).json({
            success: false,
            message: 'Access denied. Invalid or expired token.',
        });
    }
};

module.exports = authMiddleware;
