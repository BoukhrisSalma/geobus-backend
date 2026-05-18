'use strict';
/**
 * scripts/seed_super_admin.js
 * Creates (or upserts) the Super Admin account for Salma Boukhris.
 * Run once: node scripts/seed_super_admin.js
 */

require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');

const SUPER_ADMIN = {
    nom: 'Boukhris',
    prenom: 'Salma',
    email: 'boukhrissalma38@gmail.com',
    mot_de_passe: 'Salma14042004',
    role: 'super_admin',
};

async function main() {
    try {
        console.log('🔐 Génération du hash bcrypt...');
        const hash = await bcrypt.hash(SUPER_ADMIN.mot_de_passe, 12);

        // Check if already exists
        const [existing] = await pool.execute(
            'SELECT id_utilisateur, email FROM utilisateurs WHERE email = ? LIMIT 1',
            [SUPER_ADMIN.email]
        );

        if (existing.length > 0) {
            // Update existing
            await pool.execute(
                `UPDATE utilisateurs 
                 SET nom = ?, prenom = ?, mot_de_passe = ?, role = 'super_admin'
                 WHERE email = ?`,
                [SUPER_ADMIN.nom, SUPER_ADMIN.prenom, hash, SUPER_ADMIN.email]
            );
            console.log(`✅ Compte super_admin mis à jour pour : ${SUPER_ADMIN.email}`);
        } else {
            // Insert new
            const [result] = await pool.execute(
                `INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe, role) VALUES (?, ?, ?, ?, 'super_admin')`,
                [SUPER_ADMIN.nom, SUPER_ADMIN.prenom, SUPER_ADMIN.email, hash]
            );
            console.log(`✅ Compte super_admin créé (ID: ${result.insertId}) pour : ${SUPER_ADMIN.email}`);
        }

        console.log('\n📋 Informations de connexion:');
        console.log(`   Email   : ${SUPER_ADMIN.email}`);
        console.log(`   Mot de passe : ${SUPER_ADMIN.mot_de_passe}`);
        console.log(`   Rôle    : super_admin`);
        console.log(`   Nom     : ${SUPER_ADMIN.prenom} ${SUPER_ADMIN.nom}`);

    } catch (err) {
        console.error('❌ Erreur:', err.message);
        process.exit(1);
    } finally {
        await pool.end();
        process.exit(0);
    }
}

main();
