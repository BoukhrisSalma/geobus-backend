'use strict';

/**
 * controllers/authController.js
 * Handles authentication logic: registration and login.
 *
 * Security considerations:
 *  - Passwords are hashed with bcrypt (cost factor 12) before storage.
 *  - JWT payload is minimal (id, role) – never includes sensitive data.
 *  - Generic error messages prevent user enumeration (OWASP A07).
 *  - Input validation rejects obviously bad data before hitting the DB.
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const UserModel = require('../models/UserModel');
const { sendResetPasswordEmail } = require('../utils/mailer');

const BCRYPT_SALT_ROUNDS = 12;

/**
 * Generates a signed JWT for the given user.
 * @param {{ id_utilisateur: number, role: string }} user
 * @returns {string}
 */
function generateToken(user) {
    const payload = {
        sub: user.id_utilisateur,  // subject – standard JWT claim
        role: user.role,
    };
    return jwt.sign(payload, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '24h',
        algorithm: 'HS256',
    });
}

// ─── Register ─────────────────────────────────────────────────────────────────

/**
 * POST /api/v1/auth/register
 * Body: { nom, prenom, email, mot_de_passe, role? }
 */
const register = async (req, res, next) => {
    try {
        const { nom, prenom, email, mot_de_passe, role } = req.body;

        // ── Basic input validation ──────────────────────────────────────────────
        if (!nom || !prenom || !email || !mot_de_passe) {
            return res.status(400).json({
                success: false,
                message: 'nom, prenom, email, and mot_de_passe are required.',
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ success: false, message: 'Invalid email format.' });
        }

        if (mot_de_passe.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 8 characters long.',
            });
        }

        // ── Whitelist check (New Enterprise Security) ──────────────────────────
        const isWhitelisted = await UserModel.isInWhitelist(email);
        if (!isWhitelisted) {
            return res.status(403).json({
                success: false,
                message: 'Cet email n\'est pas dans la liste autorisée. Veuillez contacter votre administrateur.',
            });
        }

        // ── Duplicate check ────────────────────────────────────────────────────
        const existing = await UserModel.findByEmail(email);
        if (existing) {
            return res.status(409).json({
                success: false,
                message: 'An account with this email already exists.',
            });
        }

        // ── Hash password ──────────────────────────────────────────────────────
        const hashedPassword = await bcrypt.hash(mot_de_passe, BCRYPT_SALT_ROUNDS);

        // ── Persist ────────────────────────────────────────────────────────────
        const insertId = await UserModel.createUser({
            nom,
            prenom,
            email,
            mot_de_passe: hashedPassword,
            role,          // model validates the role allowlist
        });

        // ── Respond (never echo back the password) ─────────────────────────────
        return res.status(201).json({
            success: true,
            message: 'Account created successfully.',
            data: { id_utilisateur: insertId },
        });

    } catch (err) {
        next(err);
    }
};

// ─── Login ────────────────────────────────────────────────────────────────────

/**
 * POST /api/v1/auth/login
 * Body: { email, mot_de_passe }
 */
const login = async (req, res, next) => {
    try {
        let { email, mot_de_passe } = req.body;
        email = email ? email.trim().toLowerCase() : '';

        // ── Input validation ───────────────────────────────────────────────────
        if (!email || !mot_de_passe) {
            return res.status(400).json({
                success: false,
                message: 'email and mot_de_passe are required.',
            });
        }

        // ── Lookup user ────────────────────────────────────────────────────────
        const user = await UserModel.findByEmail(email);

        // ── Constant-time comparison (prevents timing attacks + user enumeration)
        // We compare even when user === null using a dummy hash.
        const DUMMY_HASH = '$2a$12$invalidhashusedtopreventtimingattacksonloginXXXXXXXXXXX';
        const hashToCompare = user ? user.mot_de_passe : DUMMY_HASH;
        const isPasswordValid = await bcrypt.compare(mot_de_passe, hashToCompare);

        if (!user || !isPasswordValid) {
            console.log(`❌ Login Failed for: ${email}`);
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.',
            });
        }

        // ── Account status check ─────────────────────────────────────────────
        if (!user.is_active) {
            console.log(`⚠️ Account Deactivated: ${email}`);
            return res.status(403).json({
                success: false,
                message: 'Compte en attente de validation.',
            });
        }

        console.log(`✅ Login Success: ${email}`);

        // ── Issue JWT ──────────────────────────────────────────────────────────
        const token = generateToken(user);

        // ── Respond – strip sensitive fields ──────────────────────────────────
        const { mot_de_passe: _pw, ...safeUser } = user; // eslint-disable-line no-unused-vars

        return res.status(200).json({
            success: true,
            message: 'Login successful.',
            data: {
                token,
                user: safeUser,
            },
        });

    } catch (err) {
        next(err);
    }
};

/**
 * POST /api/v1/auth/forgot-password
 * Body: { email }
 */
const forgotPassword = async (req, res, next) => {
    try {
        const { email } = req.body;
        console.log(`📩 Demande de réinitialisation reçue pour: ${email}`);
        if (!email) {
            return res.status(400).json({ success: false, message: 'Email est requis.' });
        }

        const user = await UserModel.findByEmail(email);
        
        // Sécurité : ne pas confirmer l'existence de l'email directement
        if (!user) {
            return res.status(200).json({ 
                success: true, 
                message: 'Si cet email est valide, vous recevrez un code de réinitialisation.' 
            });
        }

        // Generate a 6-digit random code
        const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
        
        // Token expires in 15 minutes
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

        // Save token to database
        await UserModel.saveResetToken(user.email, resetCode, expiresAt);

        // Send Email
        const emailSent = await sendResetPasswordEmail(user.email, resetCode);

        if (emailSent) {
            return res.status(200).json({
                success: true,
                message: 'Si cet email est valide, vous recevrez un code de réinitialisation.',
            });
        } else {
            return res.status(500).json({
                success: false,
                message: 'Erreur lors de l\'envoi de l\'email.',
            });
        }

    } catch (err) {
        next(err);
    }
};

/**
 * POST /api/v1/auth/reset-password
 * Body: { token, newPassword }
 */
const resetPassword = async (req, res, next) => {
    try {
        const { token, newPassword } = req.body;

        if (!token || !newPassword) {
            return res.status(400).json({ success: false, message: 'Le code et le nouveau mot de passe sont requis.' });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({ success: false, message: 'Le mot de passe doit comporter au moins 8 caractères.' });
        }

        const user = await UserModel.findByResetToken(token);

        if (!user) {
            return res.status(400).json({ success: false, message: 'Code de réinitialisation invalide ou expiré.' });
        }

        // Hash new password
        const hashedPassword = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);

        // Update password and clear token
        await UserModel.updatePassword(user.id_utilisateur, hashedPassword);

        console.log(`✅ Mot de passe réinitialisé pour: ${user.email}`);

        return res.status(200).json({
            success: true,
            message: 'Mot de passe réinitialisé avec succès. Vous pouvez maintenant vous connecter.',
        });

    } catch (err) {
        next(err);
    }
};

module.exports = { register, login, forgotPassword, resetPassword };
