'use strict';

/**
 * models/GpsModel.js
 * Data-access layer for the `boitiers_gps` table.
 * Super Admin can manage GPS trackers referenced in the system.
 */

const { pool } = require('../config/db');

const GpsModel = {
    async findAll() {
        const [rows] = await pool.execute(`
            SELECT 
                g.*,
                b.immatriculation AS vehicule
            FROM boitiers_gps g
            LEFT JOIN bus b ON b.id_gps = g.id_gps
            ORDER BY g.id_gps
        `);
        return rows;
    },

    async findById(id) {
        const [rows] = await pool.execute(`
            SELECT 
                g.id_gps,
                g.numero_serie,
                g.numero_sim,
                g.operateur_sim,
                g.date_installation,
                g.statut,
                b.id_bus,
                b.immatriculation AS bus_immatriculation,
                b.modele AS bus_modele
            FROM boitiers_gps g
            LEFT JOIN bus b ON b.id_gps = g.id_gps
            WHERE g.id_gps = ?
            LIMIT 1
        `, [id]);
        return rows[0] || null;
    },

    async create({ numero_serie, numero_sim, operateur_sim, date_installation, statut = 'actif' }) {
        const ALLOWED_STATUTS = ['actif', 'inactif', 'maintenance', 'hors_ligne'];
        if (!ALLOWED_STATUTS.includes(statut)) {
            throw new Error(`Statut invalide: '${statut}'.`);
        }
        const [result] = await pool.execute(`
            INSERT INTO boitiers_gps (numero_serie, numero_sim, operateur_sim, date_installation, statut)
            VALUES (?, ?, ?, ?, ?)
        `, [numero_serie, numero_sim || null, operateur_sim || null, date_installation || new Date().toISOString().split('T')[0], statut]);
        return result.insertId;
    },

    async update(id, { numero_serie, numero_sim, operateur_sim, date_installation, statut }) {
        const ALLOWED_STATUTS = ['actif', 'inactif', 'maintenance', 'hors_ligne'];
        if (statut && !ALLOWED_STATUTS.includes(statut)) {
            throw new Error(`Statut invalide: '${statut}'.`);
        }
        const [result] = await pool.execute(`
            UPDATE boitiers_gps
            SET numero_serie     = COALESCE(?, numero_serie),
                numero_sim       = COALESCE(?, numero_sim),
                operateur_sim    = COALESCE(?, operateur_sim),
                date_installation = COALESCE(?, date_installation),
                statut            = COALESCE(?, statut)
            WHERE id_gps = ?
        `, [numero_serie || null, numero_sim || null, operateur_sim || null, date_installation || null, statut || null, id]);
        return result.affectedRows;
    },

    async delete(id) {
        // Check if GPS is assigned to a bus first
        const [buses] = await pool.execute('SELECT id_bus FROM bus WHERE id_gps = ? LIMIT 1', [id]);
        if (buses.length > 0) {
            throw new Error('Ce boitier GPS est assigné à un bus. Retirez-le d\'abord du bus avant de le supprimer.');
        }
        const [result] = await pool.execute('DELETE FROM boitiers_gps WHERE id_gps = ?', [id]);
        return result.affectedRows;
    },
};

module.exports = GpsModel;
