'use strict';

/**
 * models/ConducteurModel.js
 * Data-access layer for the `conducteurs` table.
 * Schema: id_conducteur, nom, prenom, telephone, numero_permis, statut
 */

const { pool } = require('../config/db');

const ConducteurModel = {

  async findAll() {
    const [rows] = await pool.execute(`
      SELECT id_conducteur, nom, prenom, email, telephone, numero_permis, photo_url, statut, date_recrutement
      FROM conducteurs
      ORDER BY nom, prenom
    `);
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.execute(`
      SELECT id_conducteur, nom, prenom, email, telephone, numero_permis, photo_url, statut, date_recrutement
      FROM conducteurs
      WHERE id_conducteur = ?
      LIMIT 1
    `, [id]);
    return rows[0] || null;
  },

  async findByPermis(numero_permis) {
    const [rows] = await pool.execute(`
      SELECT id_conducteur FROM conducteurs
      WHERE numero_permis = ? LIMIT 1
    `, [numero_permis]);
    return rows[0] || null;
  },

  async create({ nom, prenom, email, telephone, numero_permis, photo_url, statut = 'actif', date_recrutement }) {
    const ALLOWED = ['actif', 'inactif', 'en_conge'];
    if (!ALLOWED.includes(statut)) throw new Error(`Invalid statut: '${statut}'.`);

    const [result] = await pool.execute(`
      INSERT INTO conducteurs (nom, prenom, email, telephone, numero_permis, photo_url, statut, date_recrutement)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [nom, prenom, email || null, telephone || null, numero_permis, photo_url || null, statut, date_recrutement || new Date()]);
    return result.insertId;
  },

  async update(id, { nom, prenom, email, telephone, numero_permis, photo_url, statut, date_recrutement }) {
    const ALLOWED = ['actif', 'inactif', 'en_conge'];
    if (statut && !ALLOWED.includes(statut)) throw new Error(`Invalid statut: '${statut}'.`);

    const [result] = await pool.execute(`
      UPDATE conducteurs
      SET nom = COALESCE(?, nom),
          prenom = COALESCE(?, prenom),
          email = COALESCE(?, email),
          telephone = COALESCE(?, telephone),
          numero_permis = COALESCE(?, numero_permis),
          photo_url = COALESCE(?, photo_url),
          statut = COALESCE(?, statut),
          date_recrutement = COALESCE(?, date_recrutement)
      WHERE id_conducteur = ?
    `, [nom || null, prenom || null, email || null, telephone || null, numero_permis || null, photo_url || null, statut || null, date_recrutement || null, id]);
    return result.affectedRows;
  },

  async delete(id) {
    const [result] = await pool.execute(`
      DELETE FROM conducteurs WHERE id_conducteur = ?
    `, [id]);
    return result.affectedRows;
  },
};

module.exports = ConducteurModel;
