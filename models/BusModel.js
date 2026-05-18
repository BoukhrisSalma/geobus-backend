'use strict';

/**
 * models/BusModel.js
 * Data-access layer for the `bus` table.
 * Schema: id_bus, immatriculation, capacite, modele, id_gps (FK → boitiers_gps)
 */

const { pool } = require('../config/db');

const BusModel = {

  async findAll() {
    const [rows] = await pool.execute(`
      SELECT
        b.id_bus,
        b.immatriculation,
        b.capacite,
        b.modele,
        b.annee_fabrication,
        b.derniere_maintenance,
        b.id_gps,
        b.photo_url,
        g.numero_serie   AS gps_serie,
        g.statut         AS gps_statut
      FROM bus b
      LEFT JOIN boitiers_gps g ON b.id_gps = g.id_gps
      ORDER BY b.immatriculation
    `);
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.execute(`
      SELECT
        b.id_bus,
        b.immatriculation,
        b.capacite,
        b.modele,
        b.annee_fabrication,
        b.derniere_maintenance,
        b.id_gps,
        b.photo_url,
        g.numero_serie   AS gps_serie,
        g.statut         AS gps_statut
      FROM bus b
      LEFT JOIN boitiers_gps g ON b.id_gps = g.id_gps
      WHERE b.id_bus = ?
      LIMIT 1
    `, [id]);
    return rows[0] || null;
  },

  async findByImmatriculation(immatriculation) {
    const [rows] = await pool.execute(`
      SELECT id_bus FROM bus WHERE immatriculation = ? LIMIT 1
    `, [immatriculation]);
    return rows[0] || null;
  },

  async create({ immatriculation, capacite, modele, annee_fabrication, derniere_maintenance, id_gps, photo_url }) {
    const [result] = await pool.execute(`
      INSERT INTO bus (immatriculation, capacite, modele, annee_fabrication, derniere_maintenance, id_gps, photo_url)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [immatriculation, capacite || null, modele || null, annee_fabrication || null, derniere_maintenance || null, id_gps || null, photo_url || null]);
    return result.insertId;
  },

  async update(id, { immatriculation, capacite, modele, annee_fabrication, derniere_maintenance, id_gps, photo_url }) {
    const [result] = await pool.execute(`
      UPDATE bus
      SET immatriculation = COALESCE(?, immatriculation),
          capacite        = COALESCE(?, capacite),
          modele          = COALESCE(?, modele),
          annee_fabrication = COALESCE(?, annee_fabrication),
          derniere_maintenance = COALESCE(?, derniere_maintenance),
          id_gps          = COALESCE(?, id_gps),
          photo_url       = COALESCE(?, photo_url)
      WHERE id_bus = ?
    `, [immatriculation || null, capacite || null, modele || null, annee_fabrication || null, derniere_maintenance || null, id_gps || null, photo_url || null, id]);
    return result.affectedRows;
  },

  async delete(id) {
    const [result] = await pool.execute(`
      DELETE FROM bus WHERE id_bus = ?
    `, [id]);
    return result.affectedRows;
  },
};

module.exports = BusModel;
