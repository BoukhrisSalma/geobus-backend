'use strict';

/**
 * scripts/seed.js — Création des comptes de test GeoBus
 *
 * Crée 3 comptes dans la table `utilisateurs` :
 *   1. super_admin  — accès total à la plateforme
 *   2. admin        — gestion d'une agence / flotte
 *   3. passager     — utilisateur standard
 *
 * Sécurité :
 *   - Les mots de passe sont hashés avec bcrypt (12 rounds) avant insertion
 *   - Aucun mot de passe en clair n'est stocké en base
 *   - Les requêtes utilisent des placeholders (?) — OWASP A03
 *
 * Utilisation :
 *   node scripts/seed.js
 */

require('dotenv').config();
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

const BCRYPT_ROUNDS = 12;

// ── Comptes à créer ──────────────────────────────────────────────────────────
const SEED_USERS = [
    {
        nom: 'Admin',
        prenom: 'Super',
        email: 'superadmin@geobus.io',
        mot_de_passe: 'SuperAdmin@2025!',
        role: 'super_admin',
    },
    {
        nom: 'Agence',
        prenom: 'Admin',
        email: 'admin@geobus.io',
        mot_de_passe: 'AdminAgence@2025!',
        role: 'admin',
    },
    {
        nom: 'Test',
        prenom: 'Passager',
        email: 'passager@geobus.io',
        mot_de_passe: 'Passager@2025!',
        role: 'passager',
    },
];

// ── Connexion DB ─────────────────────────────────────────────────────────────
const cfg = {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'GeoBus_DB',
};

(async () => {
    console.log('\n──────────────────────────────────────────────────────');
    console.log('  GeoBus — Seed Script (comptes de test)');
    console.log('──────────────────────────────────────────────────────');
    console.log(`  Host: ${cfg.host}:${cfg.port}  DB: ${cfg.database}\n`);

    let conn;
    try {
        conn = await mysql.createConnection(cfg);
        console.log('✅  Connecté à MySQL.\n');

        for (const u of SEED_USERS) {
            // Vérifie si le compte existe déjà (par email)
            const [rows] = await conn.execute(
                'SELECT id_utilisateur FROM utilisateurs WHERE email = ? LIMIT 1',
                [u.email]
            );

            if (rows.length > 0) {
                console.log(`⚠️   Compte déjà existant — ignoré : ${u.email} (${u.role})`);
                continue;
            }

            // Hash du mot de passe
            const hash = await bcrypt.hash(u.mot_de_passe, BCRYPT_ROUNDS);

            // Insertion
            const [result] = await conn.execute(
                'INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe, role) VALUES (?, ?, ?, ?, ?)',
                [u.nom, u.prenom, u.email, hash, u.role]
            );

            console.log(`✅  Compte créé  [id=${result.insertId}]`);
            console.log(`    Email  : ${u.email}`);
            console.log(`    Rôle   : ${u.role}`);
            console.log(`    Mdp    : ${u.mot_de_passe}`);
            console.log();
        }

        console.log('──────────────────────────────────────────────────────');
        console.log('🎉  Seed terminé. Voici un récapitulatif des comptes :');
        console.log('──────────────────────────────────────────────────────\n');

        console.log('  ┌─────────────────────────────────────────────────────┐');
        console.log('  │              COMPTES DE CONNEXION GEOBUS             │');
        console.log('  ├──────────────┬────────────────────────┬─────────────┤');
        console.log('  │ Rôle         │ Email                  │ Mot de passe│');
        console.log('  ├──────────────┼────────────────────────┼─────────────┤');
        console.log('  │ super_admin  │ superadmin@geobus.io   │ SuperAdmin@ │');
        console.log('  │              │                        │ 2025!       │');
        console.log('  ├──────────────┼────────────────────────┼─────────────┤');
        console.log('  │ admin        │ admin@geobus.io        │ AdminAgence@│');
        console.log('  │              │                        │ 2025!       │');
        console.log('  ├──────────────┼────────────────────────┼─────────────┤');
        console.log('  │ passager     │ passager@geobus.io     │ Passager@   │');
        console.log('  │              │                        │ 2025!       │');
        console.log('  └──────────────┴────────────────────────┴─────────────┘\n');
        console.log('  URL de connexion : http://localhost:5174/login\n');

    } catch (err) {
        console.error('\n❌  Erreur :', err.message);
        if (err.code === 'ER_NO_SUCH_TABLE') {
            console.error('    → La table `utilisateurs` n\'existe pas encore.');
            console.error('    → Lancez d\'abord votre migration SQL.\n');
        }
        process.exit(1);
    } finally {
        if (conn) await conn.end();
    }
})();
