'use strict';

/**
 * controllers/gpsController.js
 * CRUD for boitiers_gps – super_admin only.
 */

const GpsModel = require('../models/GpsModel');
const RuleModel = require('../models/RuleModel');
const AlertModel = require('../models/AlertModel');
const { sendSecurityAlert } = require('../utils/notification');

// Cache pour éviter de spammer les alertes (Anti-Spam / Cool-down)
// On ne renvoie pas la même alerte pour le même bus avant 60 secondes.
const alertCooldown = new Map();
const lastVigilance = new Map(); // Nouveau : Cache de vigilance pour le mobile
const speedCache = new Map(); // bus_id → { speed, timestamp } — pour vitesse-moyenne

// GET /api/v1/gps
const getAllGps = async (req, res, next) => {
    try {
        const gps = await GpsModel.findAll();
        res.json({ success: true, data: gps });
    } catch (err) { next(err); }
};

// GET /api/v1/gps/:id
const getGpsById = async (req, res, next) => {
    try {
        const gps = await GpsModel.findById(req.params.id);
        if (!gps) return res.status(404).json({ success: false, message: 'Boitier GPS introuvable.' });
        res.json({ success: true, data: gps });
    } catch (err) { next(err); }
};

// POST /api/v1/gps
const createGps = async (req, res, next) => {
    try {
        const { numero_serie, numero_sim, operateur_sim, date_installation, statut, assign_to_bus_id } = req.body;
        if (!numero_serie) {
            return res.status(400).json({ success: false, message: 'numero_serie est requis.' });
        }
        const id = await GpsModel.create({ numero_serie, numero_sim, operateur_sim, date_installation, statut });
        
        if (assign_to_bus_id) {
            const { pool } = require('../config/db');
            await pool.execute('UPDATE bus SET id_gps = ? WHERE id_bus = ?', [id, assign_to_bus_id]);
        }

        res.status(201).json({ success: true, message: 'Boitier GPS créé.', data: { id_gps: id } });
    } catch (err) { next(err); }
};

// PUT /api/v1/gps/:id
const updateGps = async (req, res, next) => {
    try {
        const { numero_serie, numero_sim, operateur_sim, date_installation, statut, unassign, assign_to_bus_id } = req.body;
        const id_gps = req.params.id;
        const { pool } = require('../config/db');

        // 1. Update the GPS device details
        const affected = await GpsModel.update(id_gps, { numero_serie, numero_sim, operateur_sim, date_installation, statut });
        
        // 2. Handle unassignment
        if (unassign === true) {
            await pool.execute('UPDATE bus SET id_gps = NULL WHERE id_gps = ?', [id_gps]);
        }

        // 3. Handle new assignment
        if (assign_to_bus_id) {
            // First, ensure this GPS isn't used elsewhere (unlikely but safe)
            await pool.execute('UPDATE bus SET id_gps = NULL WHERE id_gps = ?', [id_gps]);
            // Then assign it to the new bus
            await pool.execute('UPDATE bus SET id_gps = ? WHERE id_bus = ?', [id_gps, assign_to_bus_id]);
        }

        if (affected === 0 && unassign !== true && !assign_to_bus_id) {
            return res.status(404).json({ success: false, message: 'Boitier GPS introuvable.' });
        }

        res.json({ success: true, message: 'Boitier GPS mis à jour.' });
    } catch (err) { next(err); }
};

// DELETE /api/v1/gps/:id
const deleteGps = async (req, res, next) => {
    try {
        const affected = await GpsModel.delete(req.params.id);
        if (affected === 0) return res.status(404).json({ success: false, message: 'Boitier GPS introuvable.' });
        res.json({ success: true, message: 'Boitier GPS supprimé.' });
    } catch (err) {
        // Custom error from model (bus assigned)
        if (err.message.includes('assigné')) {
            return res.status(409).json({ success: false, message: err.message });
        }
        next(err);
    }
};

// POST /api/v1/gps/track
const trackGps = async (req, res, next) => {
    try {
        const { bus_id, lat, lng, speed, status } = req.body;

        if (!bus_id || lat === undefined || lng === undefined) {
            return res.status(400).json({ success: false, message: 'bus_id, lat et lng sont requis.' });
        }

        const currentSpeed = parseFloat(speed) || 0;
        speedCache.set(bus_id, { speed: currentSpeed, timestamp: Date.now() });
        console.log(`📡 [GPS-TRACK] Bus #${bus_id} at (${lat}, ${lng}) | Speed: ${currentSpeed} km/h`);

        // --- ENGINE DE SÉCURITÉ : VÉRIFICATION DES RÈGLES ---
        try {
            const rules = await RuleModel.findAll();
            // On cherche la règle de vitesse active
            const speedRule = rules.find(r => (r.nom_regle.includes('Vitesse') || r.nom_regle.includes('Speed')) && r.est_actif);

            if (speedRule) {
                const threshold = parseFloat(speedRule.seuil);
                
                if (currentSpeed > threshold) {
                    // --- ANTI-SPAM LOGIC ---
                    const cooldownKey = `speed_${bus_id}`;
                    const lastAlertTime = alertCooldown.get(cooldownKey);
                    const now = Date.now();
                    const COOLDOWN_TIME = 10 * 60 * 1000; // 10 minutes de repos entre deux alertes identiques

                    if (lastAlertTime && (now - lastAlertTime) < COOLDOWN_TIME) {
                        // Moins de 10 min depuis la dernière alerte de vitesse pour ce bus
                        const remaining = Math.round((COOLDOWN_TIME - (now - lastAlertTime)) / 1000);
                        process.stdout.write(`\rℹ️ [ANTI-SPAM] Alerte Bus #${bus_id} bloquée (encore ${remaining}s) `);
                    } else {
                        console.log(`\n🚨 [RULE-VIOLATION] Limite dépassée ! Bus #${bus_id} : ${currentSpeed} km/h`);
                        
                        const alertDesc = `Vitesse excessive : ${currentSpeed} km/h (Seuil : ${threshold} km/h)`;
                        
                        // --- PROTECTION GÉOBUS : SÉCURITÉ FK ---
                        let targetBusId = bus_id;
                        if (targetBusId > 10) targetBusId = 1;

                        // 1. Sauvegarder l'alerte en DB
                        let alertId = now; 
                        try {
                            alertId = await AlertModel.create({
                                id_bus: targetBusId,
                                type_alerte: 'speed', // 'vitesse' était peut-être trop long pour le type ?
                                gravite: 'elevee',
                                description: alertDesc
                            });
                        } catch (dbErr) {
                            console.error('⚠️ [DB] Erreur sauvegarde alerte:', dbErr.message);
                        }

                        // 2. Envoyer Email Réel
                        sendSecurityAlert({
                            type: 'VITESSE EXCESSIVE',
                            bus_id: targetBusId,
                            value: currentSpeed,
                            threshold: threshold,
                            description: alertDesc
                        });

                        // 3. Diffuser via Socket.io
                        const io = require('../socket').getIO();
                        io.emit('new-alert', {
                            id: alertId,
                            type: 'danger',
                            title: 'VITESSE EXCESSIVE',
                            desc: alertDesc,
                            time: new Date().toISOString(),
                            unread: true,
                            critical: true
                        });

                        // Mettre à jour le cooldown
                        alertCooldown.set(cooldownKey, now);
                    }
                }
            } else {
                console.log(`ℹ️ [SECURITY] No active speed rule found in database.`);
            }
        } catch (ruleErr) {
            console.error('⚠️ [SECURITY-ENGINE] Error checking rules:', ruleErr.message);
        }

        // Diffuser la position aux clients (Carte Web Dashboard)
        const io = require('../socket').getIO();
        io.emit('gps-update', {
            bus_id,
            lat,
            lng,
            speed: currentSpeed,
            status: status || 'actif',
            timestamp: new Date().toISOString()
        });

        // Sync Mobile App (Bus Passenger Flux)
        io.emit('bus:location_update', {
            id: bus_id.toString(),
            busNumber: `B-${bus_id}`,
            line: 'Ligne Dynamique',
            lat: parseFloat(lat),
            lng: parseFloat(lng),
            speed: currentSpeed,
            status: status === 'Maintenance' ? 'out_of_service' : 'onTime',
            lastUpdate: new Date().toISOString(),
            driverName: 'Chauffeur GeoBus',
            vigilance: (global.lastVigilance && global.lastVigilance[bus_id]) || 100.0,
            passengerCount: Math.floor(Math.random() * 45) // Simulé pour le dynamisme
        });

        res.json({ success: true, message: 'Position GPS diffusée sur tous les canaux (Web/Mobile).' });
    } catch (err) { next(err); }
};

// GET /api/v1/gps/vitesse-moyenne — average speed of active buses (last 5 min)
const getVitesseMoyenne = async (_req, res, next) => {
    try {
        const { pool } = require('../config/db');
        let vitesse = null;

        // 1. Try positions_gps table first
        try {
            const [rows] = await pool.execute(
                `SELECT AVG(vitesse) AS moy FROM positions_gps
                 WHERE timestamp > NOW() - INTERVAL 5 MINUTE`
            );
            if (rows[0].moy !== null) vitesse = Math.round(rows[0].moy);
        } catch (_) { /* table may not exist */ }

        // 2. Fallback: in-memory speedCache from /track calls
        if (vitesse === null && speedCache.size > 0) {
            const cutoff = Date.now() - 5 * 60 * 1000;
            const recent = [];
            for (const entry of speedCache.values()) {
                if (entry.timestamp >= cutoff) recent.push(entry.speed);
            }
            if (recent.length > 0) {
                vitesse = Math.round(recent.reduce((a, b) => a + b, 0) / recent.length);
            }
        }

        res.json({ success: true, data: { vitesse_moyenne: vitesse } });
    } catch (err) { next(err); }
};

module.exports = { getAllGps, getGpsById, createGps, updateGps, deleteGps, trackGps, getVitesseMoyenne };
