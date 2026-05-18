require('dotenv').config();
const { pool } = require('./config/db');

async function migrate() {
    try {
        console.log('🚀 Démarrage de la migration...');
        
        // 1. Ajouter la colonne is_active
        await pool.execute(`
            ALTER TABLE utilisateurs 
            ADD COLUMN is_active TINYINT(1) DEFAULT 0
        `).catch(err => {
            if (err.code === 'ER_DUP_FIELDNAME') console.log('✅ La colonne is_active existe déjà.');
            else throw err;
        });

        // 2. Créer la table whitelist_emails
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS whitelist_emails (
                email VARCHAR(255) PRIMARY KEY,
                added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // 3. S'assurer que les admins actuels (dont boukhrissalma38@gmail.com) sont actifs
        await pool.execute("UPDATE utilisateurs SET is_active = 1 WHERE role = 'super_admin'");

        console.log('✨ Migration terminée avec succès !');
        process.exit(0);
    } catch (err) {
        console.error('❌ Erreur de migration:', err);
        process.exit(1);
    }
}

migrate();
