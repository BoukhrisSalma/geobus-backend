'use strict';

/**
 * controllers/userController.js
 * CRUD for utilisateurs (admin-protected).
 */

const bcrypt = require('bcryptjs');
const UserModel = require('../models/UserModel');
const { sendWelcomeEmail, sendAccountStatusEmail } = require('../utils/notification');

const BCRYPT_SALT_ROUNDS = 12;

// GET /api/v1/users
const getAllUsers = async (req, res, next) => {
    try {
        const [rows] = await require('../config/db').pool.execute(`
      SELECT id_utilisateur, nom, prenom, email, role, is_active FROM utilisateurs ORDER BY id_utilisateur DESC
    `);
        res.json({ success: true, data: rows });
    } catch (err) { next(err); }
};

// GET /api/v1/users/:id
const getUserById = async (req, res, next) => {
    try {
        const user = await UserModel.findById(req.params.id);
        if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
        res.json({ success: true, data: user });
    } catch (err) { next(err); }
};

// POST /api/v1/users  — admin creates a user with any role
const createUser = async (req, res, next) => {
    try {
        const { nom, prenom, email, mot_de_passe, role } = req.body;
        if (!nom || !prenom || !email || !mot_de_passe) {
            return res.status(400).json({ success: false, message: 'nom, prenom, email, mot_de_passe are required.' });
        }
        const existing = await UserModel.findByEmail(email);
        if (existing) return res.status(409).json({ success: false, message: 'Email already in use.' });

        const hash = await bcrypt.hash(mot_de_passe, BCRYPT_SALT_ROUNDS);
        const id = await UserModel.createUser({ nom, prenom, email, mot_de_passe: hash, role });

        // --- ENVOI DE L'ACCÈS PAR EMAIL (Requirement Diagramme) ---
        sendWelcomeEmail({
            to: email,
            name: `${prenom} ${nom}`,
            role: role || 'admin',
            password: mot_de_passe // On envoie le mot de passe en clair à l'utilisateur par mail
        });

        res.status(201).json({ success: true, message: 'User created.', data: { id_utilisateur: id } });
    } catch (err) { next(err); }
};

// PUT /api/v1/users/:id
const updateUser = async (req, res, next) => {
    try {
        let { nom, prenom, email, role } = req.body;
        
        // Requirement 2: Capitalization at data level
        if (nom) nom = nom.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
        if (prenom) prenom = prenom.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');

        const ALLOWED_ROLES = ['super_admin', 'admin', 'passager'];
        if (role && !ALLOWED_ROLES.includes(role)) {
            return res.status(400).json({ success: false, message: `Invalid role: '${role}'.` });
        }
        const [result] = await require('../config/db').pool.execute(`
      UPDATE utilisateurs
      SET nom    = COALESCE(?, nom),
          prenom = COALESCE(?, prenom),
          email  = COALESCE(?, email),
          role   = COALESCE(?, role)
      WHERE id_utilisateur = ?
    `, [nom || null, prenom || null, email || null, role || null, req.params.id]);

        if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'User not found.' });
        res.json({ success: true, message: 'User updated.' });
    } catch (err) { next(err); }
};

// PUT /api/v1/profile
const updateProfile = async (req, res, next) => {
    try {
        const { nom, prenom, telephone } = req.body;
        const userId = req.user.sub;

        const [result] = await require('../config/db').pool.execute(`
            UPDATE utilisateurs
            SET nom = COALESCE(?, nom),
                prenom = COALESCE(?, prenom),
                telephone = COALESCE(?, telephone)
            WHERE id_utilisateur = ?
        `, [nom || null, prenom || null, telephone || null, userId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Utilisateur introuvable.' });
        }

        res.json({ success: true, message: 'Profil mis à jour' });
    } catch (err) { next(err); }
};

// GET /api/v1/profile
const getProfile = async (req, res, next) => {
    try {
        const userId = req.user.sub;
        const [rows] = await require('../config/db').pool.execute(`
            SELECT id_utilisateur, nom, prenom, email, telephone, photo_url, role, is_active, date_creation AS created_at
            FROM utilisateurs
            WHERE id_utilisateur = ?
            LIMIT 1
        `, [userId]);

        const user = rows[0];
        if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

        res.json({ success: true, data: user });
    } catch (err) { next(err); }
};

// PUT /api/v1/profile/photo
const updateProfilePhoto = async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'Aucun fichier image reçu.' });
        }
        const photoUrl = `/uploads/profiles/${req.file.filename}`;
        const userId = req.user.sub;

        await require('../config/db').pool.execute(
            'UPDATE utilisateurs SET photo_url = ? WHERE id_utilisateur = ?',
            [photoUrl, userId]
        );

        res.json({
            success: true,
            photo_url: photoUrl
        });
    } catch (err) { next(err); }
};

// DELETE /api/v1/users/:id
const deleteUser = async (req, res, next) => {
    try {
        // Prevent self-deletion
        if (parseInt(req.params.id) === req.user.sub) {
            return res.status(400).json({ success: false, message: 'You cannot delete your own account.' });
        }
        const [result] = await require('../config/db').pool.execute(`
      DELETE FROM utilisateurs WHERE id_utilisateur = ?
    `, [req.params.id]);
        if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'User not found.' });
        res.json({ success: true, message: 'User deleted.' });
    } catch (err) { next(err); }
};

// PATCH /api/v1/users/:id/password — super_admin resets a user's password
const resetPassword = async (req, res, next) => {
    try {
        const { mot_de_passe } = req.body;
        if (!mot_de_passe || mot_de_passe.length < 8) {
            return res.status(400).json({ success: false, message: 'Le mot de passe doit contenir au moins 8 caractères.' });
        }
        // Prevent changing own password via this endpoint
        if (parseInt(req.params.id) === req.user.sub) {
            return res.status(400).json({ success: false, message: 'Utilisez votre profil pour modifier votre propre mot de passe.' });
        }
        const hash = await bcrypt.hash(mot_de_passe, BCRYPT_SALT_ROUNDS);
        const [result] = await require('../config/db').pool.execute(
            'UPDATE utilisateurs SET mot_de_passe = ? WHERE id_utilisateur = ?',
            [hash, req.params.id]
        );
        if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Utilisateur introuvable.' });
        res.json({ success: true, message: 'Mot de passe réinitialisé avec succès.' });
    } catch (err) { next(err); }
};

// POST /api/v1/users/me/photo — upload profile photo for the logged-in user
const uploadPhoto = async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'Aucun fichier image reçu.' });
        }
        // Build the public URL served by Express static middleware
        const photoUrl = `/uploads/profiles/${req.file.filename}`;

        // Save photo_url to the database for the logged-in user
        const [result] = await require('../config/db').pool.execute(
            'UPDATE utilisateurs SET photo_url = ? WHERE id_utilisateur = ?',
            [photoUrl, req.user.sub]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Utilisateur introuvable.' });
        }
        res.json({
            success: true,
            message: 'Photo de profil mise à jour avec succès.',
            data: { photo_url: photoUrl }
        });
    } catch (err) { next(err); }
};

/**
 * PATCH /api/v1/users/:id/status
 * Super Admin only
 */
const toggleStatus = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { is_active } = req.body;
        
        // Fetch user info first for the email
        const user = await UserModel.findById(id);
        if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

        await UserModel.updateStatus(id, is_active ? 1 : 0);

        // --- NOTIFICATION CHANGEMENT STATUT ---
        sendAccountStatusEmail({
            to: user.email,
            name: `${user.prenom} ${user.nom}`,
            isActive: is_active
        });

        res.json({ success: true, message: 'Statut utilisateur mis à jour.' });
    } catch (err) { next(err); }
};

/**
 * PATCH /api/v1/users/:id/deactivate
 * Super Admin only
 */
const deactivateUser = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { is_active } = req.body; // Expecting { is_active: false }

        if (is_active !== false) {
            return res.status(400).json({ success: false, message: 'Cette action ne permet que la désactivation.' });
        }

        const user = await UserModel.findById(id);
        if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

        await UserModel.updateStatus(id, 0);

        // --- NOTIFICATION ---
        sendAccountStatusEmail({
            to: user.email,
            name: `${user.prenom} ${user.nom}`,
            isActive: false
        });

        res.json({ success: true, message: 'Compte désactivé avec succès.' });
    } catch (err) { next(err); }
};

/**
 * Whitelist Management (Super Admin only)
 */
const getWhitelist = async (req, res, next) => {
    try {
        const list = await UserModel.getWhitelist();
        res.json({ success: true, data: list });
    } catch (err) { next(err); }
};

const addToWhitelist = async (req, res, next) => {
    try {
        const { email, nom, agence, statut, region } = req.body;
        if (!email) return res.status(400).json({ success: false, message: 'Email requis.' });
        await UserModel.addToWhitelist(email, nom || '', agence || '', statut || 'en_attente', region || '');
        res.json({ success: true, message: 'Email ajouté à la whitelist avec succès.' });
    } catch (err) { next(err); }
};

const removeFromWhitelist = async (req, res, next) => {
    try {
        const { email } = req.params;
        await UserModel.removeFromWhitelist(email);
        res.json({ success: true, message: 'Email retiré de la whitelist.' });
    } catch (err) { next(err); }
};

/**
 * PATCH /api/v1/users/:id/role
 * Super Admin only
 */
const updateUserRole = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { role } = req.body;
        const ALLOWED_ROLES = ['super_admin', 'admin', 'passager'];

        if (!ALLOWED_ROLES.includes(role)) {
            return res.status(400).json({ success: false, message: `Rôle invalide: '${role}'.` });
        }

        await require('../config/db').pool.execute(
            'UPDATE utilisateurs SET role = ? WHERE id_utilisateur = ?',
            [role, id]
        );

        res.json({ success: true, message: 'Rôle mis à jour.' });
    } catch (err) { next(err); }
};

module.exports = { 
    getAllUsers, 
    getUserById, 
    createUser, 
    updateUser, 
    deleteUser, 
    resetPassword, 
    uploadPhoto,
    updateProfile,
    getProfile,
    updateProfilePhoto,
    toggleStatus,
    deactivateUser,
    updateUserRole,
    getWhitelist,
    addToWhitelist,
    removeFromWhitelist
};

