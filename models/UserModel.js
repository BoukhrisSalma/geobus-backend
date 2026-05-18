'use strict';

/**
 * models/UserModel.js
 * Data-access layer for the `utilisateurs` table.
 * ALL queries use parameterized placeholders (?) – never string interpolation.
 * This is the primary defence against SQL Injection (OWASP A03).
 */

const { pool } = require('../config/db');

const UserModel = {
  /**
   * Finds a user by their email address.
   * Returns the full row (including hashed password) so the controller
   * can perform bcrypt comparison. Never expose this object directly to clients.
   *
   * @param {string} email
   * @returns {Promise<Object|null>} user row or null
   */
  async findByEmail(email) {
    const sql = `
      SELECT
        id_utilisateur,
        nom,
        prenom,
        email,
        mot_de_passe,
        role,
        is_active
      FROM utilisateurs
      WHERE email = ?
      LIMIT 1
    `;
    const [rows] = await pool.execute(sql, [email]);
    return rows[0] || null;
  },

  /**
   * Finds a user by their primary key.
   * Excludes the hashed password from the result.
   *
   * @param {number} id
   * @returns {Promise<Object|null>}
   */
  async findById(id) {
    const sql = `
      SELECT
        id_utilisateur,
        nom,
        prenom,
        email,
        role,
        is_active,
        photo_url,
        telephone,
        date_creation AS created_at
      FROM utilisateurs
      WHERE id_utilisateur = ?
      LIMIT 1
    `;
    const [rows] = await pool.execute(sql, [id]);
    return rows[0] || null;
  },

  /**
   * Inserts a new user.
   * The password MUST already be hashed before calling this method.
   *
   * @param {Object} userData
   * @param {string} userData.nom
   * @param {string} userData.prenom
   * @param {string} userData.email
   * @param {string} userData.mot_de_passe  – bcrypt hash
   * @param {string} [userData.role='passager']
   * @returns {Promise<number>} insertId of the newly created user
   */
  async createUser({ nom, prenom, email, mot_de_passe, role = 'passager' }) {
    const ALLOWED_ROLES = ['super_admin', 'admin', 'passager'];
    if (!ALLOWED_ROLES.includes(role)) {
      throw new Error(`Invalid role: '${role}'.`);
    }

    // Le Super Admin est actif par défaut, les autres doivent être activés
    const is_active = role === 'super_admin' ? 1 : 0;

    const sql = `
      INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe, role, is_active)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    const [result] = await pool.execute(sql, [nom, prenom, email, mot_de_passe, role, is_active]);
    return result.insertId;
  },

  /**
   * Checks if an email is present in the whitelist table.
   * @param {string} email 
   * @returns {Promise<boolean>}
   */
  async isInWhitelist(email) {
    const sql = "SELECT 1 FROM whitelist_emails WHERE email = ? LIMIT 1";
    const [rows] = await pool.execute(sql, [email]);
    return rows.length > 0;
  },

  /**
   * Updates the activation status of a user.
   * @param {number} id 
   * @param {number} is_active (0 or 1)
   */
  async updateStatus(id, is_active) {
    const sql = "UPDATE utilisateurs SET is_active = ? WHERE id_utilisateur = ?";
    await pool.execute(sql, [is_active, id]);
  },

  /**
   * Returns all emails in the whitelist.
   */
  async getWhitelist() {
    const sql = "SELECT email, nom, agence, statut, region, added_at FROM whitelist_emails ORDER BY added_at DESC";
    const [rows] = await pool.execute(sql);
    return rows;
  },

  /**
   * Adds an email to the whitelist.
   */
  async addToWhitelist(email, nom = '', agence = '', statut = 'en_attente', region = '') {
    const sql = `
      INSERT INTO whitelist_emails (email, nom, agence, statut, region) 
      VALUES (?, ?, ?, ?, ?) 
      ON DUPLICATE KEY UPDATE 
        nom    = VALUES(nom), 
        agence = VALUES(agence),
        statut = VALUES(statut),
        region = VALUES(region)
    `;
    await pool.execute(sql, [email, nom, agence, statut, region]);
  },

  /**
   * Removes an email from the whitelist.
   */
  async removeFromWhitelist(email) {
    const sql = "DELETE FROM whitelist_emails WHERE email = ?";
    await pool.execute(sql, [email]);
  },

  /**
   * Returns all users with their status.
   */
  async getAllUsers() {
    const sql = "SELECT id_utilisateur, nom, prenom, email, role, is_active, photo_url FROM utilisateurs ORDER BY nom ASC";
    const [rows] = await pool.execute(sql);
    return rows;
  },

  /**
   * Saves a reset token for a user.
   * @param {string} email
   * @param {string} token
   * @param {Date} expires
   */
  async saveResetToken(email, token, expires) {
    const sql = "UPDATE utilisateurs SET reset_token = ?, reset_token_expires = ? WHERE email = ?";
    await pool.execute(sql, [token, expires, email]);
  },

  /**
   * Finds a user by a valid reset token.
   * @param {string} token
   */
  async findByResetToken(token) {
    const sql = `
      SELECT id_utilisateur, email, reset_token_expires 
      FROM utilisateurs 
      WHERE reset_token = ? AND reset_token_expires > NOW()
      LIMIT 1
    `;
    const [rows] = await pool.execute(sql, [token]);
    return rows[0] || null;
  },

  /**
   * Updates the user's password and clears the reset token.
   * @param {number} id
   * @param {string} hashed_password
   */
  async updatePassword(id, hashed_password) {
    const sql = "UPDATE utilisateurs SET mot_de_passe = ?, reset_token = NULL, reset_token_expires = NULL WHERE id_utilisateur = ?";
    await pool.execute(sql, [hashed_password, id]);
  },
};

module.exports = UserModel;
