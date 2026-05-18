'use strict';

const StatsModel = require('../models/StatsModel');

/**
 * GET /api/v1/stats/performance
 */
const getPerformanceStats = async (req, res, next) => {
    try {
        const range = req.query.range || '7';
        console.log(`[BI] Requesting range: ${range} days`);

        const [punctuality, delays, trips, daily] = await Promise.all([
            StatsModel.getGlobalPunctuality(range),
            StatsModel.getDelayAnalysis(range),
            StatsModel.getTripHistory(10, 0),
            StatsModel.getDailyStats(range)
        ]);

        console.log(`[BI] Punctuality: ${punctuality}%, Trips found: ${trips?.length || 0}`);

        res.json({
            success: true,
            data: {
                global_punctuality: Math.round(punctuality || 0),
                delay_analysis: delays || [],
                trip_history: trips || [],
                daily_stats: daily || []
            }
        });
    } catch (err) {
        console.error('[BI] Controller ERROR:', err.message);
        next(err);
    }
};

/**
 * GET /api/v1/stats/history
 */
const getTripHistory = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;
        console.log(`[BI] Pagination: page=${page}, offset=${offset}`);

        const trips = await StatsModel.getTripHistory(limit, offset);
        res.json({ success: true, data: trips });
    } catch (err) {
        console.error('[BI] History ERROR:', err.message);
        next(err);
    }
};

/**
 * GET /api/v1/stats/agences/count?statut=...
 */
const getAgenceCount = async (req, res, next) => {
    try {
        const { statut } = req.query;
        const { pool } = require('../config/db');
        let sql = "SELECT COUNT(*) as count FROM agences";
        let params = [];
        if (statut) {
            sql += " WHERE statut = ?";
            params.push(statut);
        }
        const [rows] = await pool.execute(sql, params);
        res.json({ success: true, data: { count: rows[0].count } });
    } catch (err) { next(err); }
};

/**
 * GET /api/v1/stats/admins/count
 */
const getAdminCount = async (req, res, next) => {
    try {
        const { pool } = require('../config/db');
        const [rows] = await pool.execute("SELECT COUNT(*) as count FROM utilisateurs");
        res.json({ success: true, data: { count: rows[0].count } });
    } catch (err) { next(err); }
};

// GET /api/v1/stats/boitiers/count
const getBoitierCount = async (req, res, next) => {
    try {
        const { pool } = require('../config/db');
        const [rows] = await pool.execute("SELECT COUNT(*) as count FROM boitiers_gps");
        res.json({ success: true, data: { count: rows[0].count } });
    } catch (err) { next(err); }
};

// GET /api/v1/stats/bus/availability
const getBusAvailability = async (req, res, next) => {
    try {
        const { pool } = require('../config/db');
        const [resActifs, resTotal] = await Promise.all([
            pool.execute("SELECT COUNT(DISTINCT id_bus) AS actifs FROM trajets WHERE statut = 'en_cours'"),
            pool.execute("SELECT COUNT(*) AS total FROM bus")
        ]);

        const actifs = resActifs[0][0].actifs || 0;
        const total = resTotal[0][0].total || 0;

        const percentage = total > 0 ? (actifs / total) * 100 : 0;
        res.json({ success: true, data: { actifs, total, percentage: percentage.toFixed(1) } });
    } catch (err) { next(err); }
};


// GET /api/v1/stats/recent-delays
const getRecentDelays = async (req, res, next) => {
    try {
        const { pool } = require('../config/db');
        const [rows] = await pool.execute(`
            SELECT h.ligne,
                   TIMESTAMPDIFF(MINUTE, h.heure_prevue, h.heure_reelle) AS retard,
                   COALESCE(b.immatriculation, CONCAT('Bus #', h.id_bus)) AS immatriculation,
                   h.heure_reelle
            FROM historique_trajets h
            LEFT JOIN bus b ON h.id_bus = b.id_bus
            WHERE h.heure_reelle > h.heure_prevue
              AND TIMESTAMPDIFF(MINUTE, h.heure_prevue, h.heure_reelle) > 5
            ORDER BY h.heure_reelle DESC
            LIMIT 5
        `);
        res.json({ success: true, data: rows });
    } catch (err) { next(err); }
};

// GET /api/v1/stats/ai-suggestion
const getAISuggestion = async (req, res, next) => {
    try {
        const { pool } = require('../config/db');
        const [latest] = await pool.execute('SELECT MAX(heure_prevue) AS max_date FROM historique_trajets');
        const refDate = latest[0]?.max_date ?? new Date();

        const [lineRows] = await pool.execute(`
            SELECT h.ligne, COUNT(*) AS retards
            FROM historique_trajets h
            WHERE h.heure_reelle > h.heure_prevue
              AND TIMESTAMPDIFF(MINUTE, h.heure_prevue, h.heure_reelle) > 5
              AND h.heure_prevue >= DATE_SUB(?, INTERVAL 7 DAY)
            GROUP BY h.ligne
            ORDER BY retards DESC
            LIMIT 1
        `, [refDate]);

        if (!lineRows.length) return res.json({ success: true, data: null });

        const { ligne, retards } = lineRows[0];

        const [[peakRow], [totalRow]] = await Promise.all([
            pool.execute(`
                SELECT HOUR(heure_prevue) AS heure, COUNT(*) AS cnt
                FROM historique_trajets
                WHERE ligne = ? AND heure_reelle > heure_prevue
                  AND heure_prevue >= DATE_SUB(?, INTERVAL 7 DAY)
                GROUP BY heure ORDER BY cnt DESC LIMIT 1
            `, [ligne, refDate]),
            pool.execute(`
                SELECT COUNT(*) AS total FROM historique_trajets
                WHERE heure_prevue >= DATE_SUB(?, INTERVAL 7 DAY)
            `, [refDate])
        ]);

        const peakHour = peakRow[0]?.heure ?? 16;
        res.json({
            success: true,
            data: {
                ligne,
                retards: Number(retards),
                total: Number(totalRow[0]?.total) || 0,
                peak_start: peakHour,
                peak_end: peakHour + 2
            }
        });
    } catch (err) { next(err); }
};

module.exports = {
    getPerformanceStats,
    getTripHistory,
    getAgenceCount,
    getAdminCount,
    getBoitierCount,
    getBusAvailability,
    getRecentDelays,
    getAISuggestion
};
