'use strict';

const { pool } = require('../config/db');

const RuleModel = {
  async findAll() {
    const [rows] = await pool.execute('SELECT * FROM regles_securite');
    return rows;
  },

  async update(id, { seuil, est_actif, gravite_defaut, canal_alerte }) {
    const [result] = await pool.execute(
      `UPDATE regles_securite SET
        seuil          = COALESCE(?, seuil),
        est_actif      = COALESCE(?, est_actif),
        gravite_defaut = COALESCE(?, gravite_defaut),
        canal_alerte   = COALESCE(?, canal_alerte)
       WHERE id_regle = ?`,
      [
        seuil          !== undefined ? seuil          : null,
        est_actif      !== undefined ? (est_actif ? 1 : 0) : null,
        gravite_defaut || null,
        canal_alerte   || null,
        id,
      ]
    );
    return result.affectedRows;
  }
};

module.exports = RuleModel;
