'use strict';

const { pool } = require('../config/db');

const AgenceModel = {
    async findAll() {
        const [rows] = await pool.execute('SELECT * FROM agences ORDER BY date_creation DESC');
        return rows;
    },

    async create({ nom_agence, nom_gerant, email, region, statut = 'active' }) {
        const [result] = await pool.execute(
            'INSERT INTO agences (nom_agence, nom_gerant, email, region, statut) VALUES (?, ?, ?, ?, ?)',
            [nom_agence, nom_gerant, email, region, statut]
        );
        return result.insertId;
    },

    async update(id, { nom_agence, nom_gerant, email, region, statut }) {
        const [result] = await pool.execute(`
            UPDATE agences 
            SET nom_agence = COALESCE(?, nom_agence),
                nom_gerant = COALESCE(?, nom_gerant),
                email      = COALESCE(?, email),
                region     = COALESCE(?, region),
                statut     = COALESCE(?, statut)
            WHERE id_agence = ?
        `, [nom_agence || null, nom_gerant || null, email || null, region || null, statut || null, id]);
        return result.affectedRows;
    },

    async delete(id) {
        const [result] = await pool.execute('DELETE FROM agences WHERE id_agence = ?', [id]);
        return result.affectedRows;
    },

    async countByStatut(statut) {
        const [rows] = await pool.execute('SELECT COUNT(*) as count FROM agences WHERE statut = ?', [statut]);
        return rows[0].count;
    }
};

module.exports = AgenceModel;
