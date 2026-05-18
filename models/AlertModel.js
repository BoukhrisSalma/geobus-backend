'use strict';

const { pool } = require('../config/db');

class AlertModel {
    /**
     * Create a new alert in the database.
     * @param {Object} alertData - { id_bus, type_alerte, gravite, description }
     * @returns {Promise<number>} - Insert ID
     */
    static async create(alertData) {
        const { id_bus, type_alerte, gravite, description } = alertData;
        const sql = `
            INSERT INTO alertes (id_bus, type_alerte, gravite, description)
            VALUES (?, ?, ?, ?)
        `;
        const [result] = await pool.execute(sql, [
            id_bus,
            type_alerte || 'autre',
            gravite || 'moyenne',
            description || ''
        ]);
        return result.insertId;
    }

    /**
     * Find all alerts.
     */
    static async findAll() {
        const [rows] = await pool.execute(`
            SELECT a.*, b.immatriculation
            FROM alertes a
            LEFT JOIN bus b ON a.id_bus = b.id_bus
            ORDER BY a.date_heure DESC
            LIMIT 50
        `);
        return rows;
    }
}

module.exports = AlertModel;
