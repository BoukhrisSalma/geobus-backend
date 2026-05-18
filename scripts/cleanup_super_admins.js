'use strict';
/**
 * Nettoie la base — garde UNIQUEMENT Salma comme super_admin
 */
require('dotenv').config();
const { pool } = require('../config/db');

(async () => {
    try {
        // 1. Voir tous les super_admin
        const [rows] = await pool.execute(
            "SELECT id_utilisateur, nom, prenom, email, role FROM utilisateurs WHERE role = 'super_admin'"
        );
        console.log('\n=== Super Admins AVANT nettoyage ===');
        rows.forEach(r => console.log(`  #${r.id_utilisateur} | ${r.prenom} ${r.nom} | ${r.email}`));

        // 2. Supprimer tous sauf Salma
        const [del] = await pool.execute(
            "DELETE FROM utilisateurs WHERE role = 'super_admin' AND email != 'boukhrissalma38@gmail.com'"
        );
        console.log(`\n🗑️  Anciens super_admin supprimés : ${del.affectedRows}`);

        // 3. Vérifier le résultat
        const [after] = await pool.execute(
            "SELECT id_utilisateur, nom, prenom, email, role FROM utilisateurs WHERE role = 'super_admin'"
        );
        console.log('\n=== Super Admin APRÈS nettoyage ===');
        after.forEach(r => console.log(`  #${r.id_utilisateur} | ${r.prenom} ${r.nom} | ${r.email} ✅`));

        console.log('\n✅ Nettoyage terminé. Seule Salma Boukhris est super_admin.\n');
    } catch (err) {
        console.error('❌ Erreur:', err.message);
        process.exit(1);
    } finally {
        await pool.end();
        process.exit(0);
    }
})();
