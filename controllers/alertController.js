'use strict';

const { sendSecurityAlert } = require('../utils/notification');
const socket = require('../socket');

// Cache pour l'anti-spam (2 minutes par conducteur)
const activeAlerts = new Map(); // bus_id -> { id, vScore, severity, startTime }
const pendingEmails = new Map(); // bus_id -> Timeout object

// ━━━ THROTTLING EMAIL (1 email max par heure par bus) ━━━
const emailThrottleCache = new Map(); // bus_id -> timestamp du dernier envoi
const EMAIL_THROTTLE_MS = 60 * 60 * 1000; // 1 heure

const triggerEmergencyEmail = async (bus_id, vScore, driverName, immatriculation, ligneName) => {
    if (pendingEmails.has(bus_id)) return; // Envoi déjà en cours pour ce bus

    const now = Date.now();
    const lastSent = emailThrottleCache.get(bus_id) || 0;
    if (now - lastSent < EMAIL_THROTTLE_MS) {
        const remaining = Math.ceil((EMAIL_THROTTLE_MS - (now - lastSent)) / 60000);
        console.log(`⏳ [THROTTLE] Bus #${bus_id} — prochain email dans ${remaining} min.`);
        return;
    }

    // Marquer immédiatement pour bloquer les doublons concurrents
    pendingEmails.set(bus_id, true);
    emailThrottleCache.set(bus_id, now); // ← FIX : enregistrer l'heure d'envoi

    const timestamp = new Date().toLocaleTimeString();
    try {
        await sendSecurityAlert({
            type: "ALERTE VIGILANCE",
            bus_id,
            value: vScore,
            threshold: 80,
            description: `Bonjour,

Une alerte de vigilance a été détectée sur le réseau GeoBus.

• Conducteur : ${driverName}
• Bus : ${immatriculation}
• Vigilance détectée : ${vScore}%
• Heure de détection : ${timestamp}
• Ligne : ${ligneName || 'Non spécifiée'}

Le système a automatiquement enregistré cet incident.
Veuillez vérifier immédiatement.

— Système GeoBus (alerte automatique)`
        });
        console.log(`📧 [EMAIL SENT] Bus #${bus_id} — prochain email possible dans 1h.`);
    } catch (e) {
        console.error(`❌ [EMAIL ERROR] Bus #${bus_id}:`, e.message);
        emailThrottleCache.delete(bus_id); // Permettre un retry si l'envoi a échoué
    } finally {
        pendingEmails.delete(bus_id);
    }
};

const AlertModel = require('../models/AlertModel');
const { pool } = require('../config/db');

// POST /api/v1/alerts/drowsiness
const receiveDrowsinessAlert = async (req, res, next) => {
    try {
        let { bus_id, status, vigilance } = req.body;
        const vScore = Number(vigilance);
        const now = Date.now();

        // Sécurité GeoBus
        if (!bus_id || bus_id > 100) bus_id = 1;

        // ━━━ 1. ENRICHISSEMENT DES DONNÉES (Conducteur + Bus) ━━━
        let driverName = "Non assigné";
        let immatriculation = "Inconnue";
        try {
            const [rows] = await pool.execute(`
                SELECT b.immatriculation, c.nom, c.prenom 
                FROM trajets t 
                JOIN bus b ON t.id_bus = b.id_bus 
                LEFT JOIN conducteurs c ON t.id_conducteur = c.id_conducteur 
                WHERE t.id_bus = ? AND t.statut = 'en_cours'
                LIMIT 1
            `, [bus_id]);
            
            if (rows.length > 0) {
                driverName = rows[0].nom ? `${rows[0].prenom} ${rows[0].nom}` : "Non assigné";
                immatriculation = rows[0].immatriculation;
            } else {
                const [busRow] = await pool.execute('SELECT immatriculation FROM bus WHERE id_bus = ?', [bus_id]);
                if (busRow.length > 0) immatriculation = busRow[0].immatriculation;
            }
        } catch (dbErr) { console.error("Enrichment error:", dbErr.message); }

        const alertMsg = `⚠️ Vigilance ${vScore}% détectée — ${driverName} — Bus ${immatriculation}`;
        const severity = vScore < 70 ? 'elevee' : 'moyenne';

        // ━━━ 2. LOGIQUE DE DÉCLENCHEMENT (< 80%) ━━━
        if (vScore < 80 || status === 'drowsy' || status === 'distracted') {
            const existing = activeAlerts.get(bus_id);
            
            // On réinitialise le timer de récupération si on rechute
            if (existing) {
                if (existing.recoveryStart) {
                    console.log(`📉 [RECUL] Bus #${bus_id} a rechuté. Reset timer.`);
                    existing.recoveryStart = null;
                }
            }

            const shouldCreate = !existing || (now - existing.startTime > 120000);

            if (shouldCreate) {
                const alertId = await AlertModel.create({
                    id_bus: bus_id,
                    type_alerte: 'vigilance',
                    gravite: severity,
                    description: alertMsg,
                    statut: 'active' // Initial state
                });
                activeAlerts.set(bus_id, { id: alertId, vScore, severity, startTime: now, recoveryStart: null });
            }

            // Email
            triggerEmergencyEmail(bus_id, vScore, driverName, immatriculation);

            // Socket pour Toast
            socket.getIO().emit('new-alert', {
                id: activeAlerts.get(bus_id)?.id,
                type: 'danger',
                title: 'VIGILANCE IA',
                desc: alertMsg,
                time: new Date().toISOString(),
                statut: 'active',
                driver: driverName
            });

        } else {
            // ━━━ 3. LOGIQUE DE RÉSOLUTION (>= 80%) ━━━
            const active = activeAlerts.get(bus_id);
            if (active) {
                if (!active.recoveryStart) {
                    active.recoveryStart = now;
                    console.log(`⏳ [RECOVERY] Bus #${bus_id} en phase de récupération (30s)...`);
                } else if (now - active.recoveryStart >= 30000) {
                    // RÉSOLU après 30 secondes consécutives
                    try {
                        await pool.execute("UPDATE alertes SET statut = 'resolu' WHERE id_alerte = ?", [active.id]);
                        activeAlerts.delete(bus_id);
                        console.log(`✅ [RESOLVED] Alerte résolue pour Bus #${bus_id} (Stabilité 30s OK).`);
                        
                        socket.getIO().emit('alert-resolved', { id: active.id });
                    } catch (dbErr) { console.error("Resolution update error:", dbErr.message); }
                }
            }
            
            // Annuler email en attente
            if (pendingEmails.has(bus_id)) {
                clearTimeout(pendingEmails.get(bus_id));
                pendingEmails.delete(bus_id);
            }
        }

        // ━━━ 4. MISE À JOUR COMPTEUR GLOBAL ━━━
        const [countRow] = await pool.execute(`
            SELECT COUNT(*) as count FROM alertes 
            WHERE statut = 'active' AND date_heure > NOW() - INTERVAL 1 HOUR
        `);
        socket.getIO().emit('active-count-update', { count: countRow[0].count });
        
        // ━━━ 5. DIFFUSION LIVE VIGILANCE (POUR DASHBOARD & RAPPORTS) ━━━
        socket.getIO().emit('emergency-danger', {
            bus_id,
            vigilance: vScore,
            status,
            description: alertMsg,
            driver: driverName,
            immatriculation
        });

        res.status(201).json({ success: true, vigilance: vScore });
    } catch (err) {
        next(err);
    }
};

// GET /api/v1/alerts
const getAllAlerts = async (req, res, next) => {
    try {
        const alerts = await AlertModel.findAll();
        res.json({ success: true, data: alerts });
    } catch (err) {
        next(err);
    }
};

// GET /api/v1/alerts/rules
const getAllRules = async (req, res, next) => {
    try {
        const RuleModel = require('../models/RuleModel');
        const rules = await RuleModel.findAll();
        res.json({ success: true, data: rules });
    } catch (err) { next(err); }
};

// PUT /api/v1/alerts/rules/:id
const updateRule = async (req, res, next) => {
    try {
        const RuleModel = require('../models/RuleModel');
        const affected = await RuleModel.update(req.params.id, req.body);
        if (affected === 0) return res.status(404).json({ success: false, message: 'Rule not found.' });
        res.json({ success: true, message: 'Rule updated.' });
    } catch (err) { next(err); }
};

// DELETE /api/v1/alerts/clear-all
const deleteAllAlerts = async (req, res, next) => {
    try {
        const { pool } = require('../config/db');
        await pool.execute('DELETE FROM alertes');
        res.json({ success: true, message: 'Journal des alertes vidé avec succès.' });
    } catch (err) { next(err); }
};

module.exports = {
    receiveDrowsinessAlert,
    getAllAlerts,
    getAllRules,
    updateRule,
    deleteAllAlerts
};
