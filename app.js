'use strict';

/**
 * app.js
 * Express application factory.
 * Security-first setup following OWASP Top 10 recommendations.
 */

require('dotenv').config();

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const conducteurRoutes = require('./routes/conducteurRoutes');
const busRoutes = require('./routes/busRoutes');
const trajetRoutes = require('./routes/trajetRoutes');
const gpsRoutes = require('./routes/gpsRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const aiRoutes = require('./routes/aiRoutes');
const alertRoutes = require('./routes/alertRoutes');
const statsRoutes = require('./routes/statsRoutes');
const agenceRoutes = require('./routes/agenceRoutes');
const profileRoutes = require('./routes/profileRoutes');

const app = express();

// ─── Static Files (uploaded photos) ──────────────────────────────────────────
// Placé AVANT helmet et cors pour ne pas subir les restrictions de sécurité API
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), {
    setHeaders: (res) => {
        // Autorise explicitement l'accès depuis n'importe quelle origine pour les images
        res.set('Access-Control-Allow-Origin', '*');
        res.set('Cross-Origin-Resource-Policy', 'cross-origin');
    }
}));

// ─── Security Headers (OWASP A05 – Security Misconfiguration) ────────────────
app.use(helmet({
    crossOriginResourcePolicy: false, // Permet le chargement des images par le front
}));

// ─── CORS (OWASP A01 – Broken Access Control) ────────────────────────────────
const allowedOrigins = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map(o => o.trim())
    .filter(Boolean);

const corsOptions = {
    origin: (origin, callback) => {
        // En production, vérifier la liste des origines autorisées
        if (process.env.NODE_ENV === 'production') {
            if (!origin || allowedOrigins.includes(origin)) {
                callback(null, true);
            } else {
                callback(new Error(`CORS: Origin ${origin} not allowed`));
            }
        } else {
            // En développement, tout autoriser
            callback(null, true);
        }
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'bypass-tunnel-reminder'],
    exposedHeaders: ['X-Total-Count'],
    credentials: true,
    optionsSuccessStatus: 200,
};

app.use(cors(corsOptions));

// ─── Body Parsers ─────────────────────────────────────────────────────────────
// Limit payload to 10 kb to mitigate large payload DoS (OWASP A05)
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false, limit: '10kb' }));

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/profile', profileRoutes);
app.use('/api/v1/conducteurs', conducteurRoutes);
app.use('/api/v1/buses', busRoutes);
app.use('/api/v1/trajets', trajetRoutes);
app.use('/api/v1/gps', gpsRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/ai', aiRoutes);
app.use('/api/v1/alerts', alertRoutes);
app.use('/api/v1/stats', statsRoutes);
app.use('/api/v1/agences', agenceRoutes);

// ─── Health Checks ────────────────────────────────────────────────────────────
app.get('/api/v1/health', (_req, res) => {
    const start = Date.now();
    res.status(200).json({ 
        status: 'ok', 
        timestamp: new Date().toISOString(),
        latency: `${Date.now() - start}ms`
    });
});

app.get('/api/v1/health/db', async (_req, res) => {
    try {
        const { pool } = require('./config/db');
        await pool.query('SELECT 1');
        res.status(200).json({ status: 'ok' });
    } catch (err) {
        res.status(500).json({ status: 'error', message: err.message });
    }
});

app.get('/api/v1/health/iot', async (_req, res) => {
    try {
        const { pool } = require('./config/db');
        // We check the last entry in positions_gps if the table exists.
        // If it doesn't exist yet or is empty, we return a successful response with null.
        try {
            const [rows] = await pool.query('SELECT date_heure FROM positions_gps ORDER BY id_position DESC LIMIT 1');
            if (rows.length > 0) {
                res.status(200).json({ lastUpdate: rows[0].date_heure });
            } else {
                res.status(200).json({ lastUpdate: null });
            }
        } catch (dbErr) {
            // Table might not exist, but we still want to return a valid JSON
            res.status(200).json({ lastUpdate: null, info: 'Table positions_gps not found or empty' });
        }
    } catch (err) {
        res.status(500).json({ status: 'error', message: err.message });
    }
});

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((_req, res) => {
    res.status(404).json({ success: false, message: 'Route not found.' });
});

// ─── Global Error Handler ────────────────────────────────────────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
    // Never leak stack traces to the client in production
    const statusCode = err.status || 500;
    const message = process.env.NODE_ENV === 'production'
        ? 'An internal server error occurred.'
        : err.message;

    if (statusCode >= 500) {
        console.error('[ERROR]', err);
    }

    res.status(statusCode).json({ success: false, message });
});

module.exports = app;
