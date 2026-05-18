'use strict';

/**
 * models/TrajetModel.js
 * Data-access layer for the `trajets` table.
 */

const { pool } = require('../config/db');

const TrajetModel = {

    async findAll() {
        const [rows] = await pool.execute(`
            SELECT t.*, b.immatriculation as bus_plate, c.nom as driver_nom, c.prenom as driver_prenom
            FROM trajets t
            LEFT JOIN bus b ON t.id_bus = b.id_bus
            LEFT JOIN conducteurs c ON t.id_conducteur = c.id_conducteur
            ORDER BY t.heure_depart_prevue DESC
        `);
        return rows;
    },

    async create({ nom_ligne, id_bus, id_conducteur, heure_depart_prevue, heure_arrivee_prevue, statut = 'planifie' }) {
        const [result] = await pool.execute(`
            INSERT INTO trajets (nom_ligne, id_bus, id_conducteur, heure_depart_prevue, heure_arrivee_prevue, statut)
            VALUES (?, ?, ?, ?, ?, ?)
        `, [nom_ligne, id_bus, id_conducteur, heure_depart_prevue, heure_arrivee_prevue, statut]);
        return result.insertId;
    },

    async update(id, data) {
        const fields = [];
        const values = [];
        for (const [key, value] of Object.entries(data)) {
            fields.push(`${key} = ?`);
            values.push(value);
        }
        values.push(id);
        const [result] = await pool.execute(`
            UPDATE trajets SET ${fields.join(', ')} WHERE id_trajet = ?
        `, values);
        return result.affectedRows;
    },

    async delete(id) {
        const [result] = await pool.execute('DELETE FROM trajets WHERE id_trajet = ?', [id]);
        return result.affectedRows;
    }
};

module.exports = TrajetModel;
