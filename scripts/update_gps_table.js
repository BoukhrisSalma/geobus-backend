
const mysql = require('mysql2/promise');
require('dotenv').config();

const cfg = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'salma',
    database: process.env.DB_NAME || 'GeoBus_DB',
};

async function updateTable() {
    let conn;
    try {
        conn = await mysql.createConnection(cfg);
        console.log('📡 Connexion à la base de données réussie.');

        // 1. Ajouter la colonne numero_sim
        try {
            await conn.execute('ALTER TABLE boitiers_gps ADD COLUMN numero_sim VARCHAR(20) AFTER numero_serie');
            console.log('✅ Colonne numero_sim ajoutée.');
        } catch (e) {
            if (e.code === 'ER_DUP_COLUMN_NAMES') console.log('ℹ️ Colonne numero_sim existe déjà.');
            else throw e;
        }

        // 2. Ajouter la colonne operateur_sim
        try {
            await conn.execute('ALTER TABLE boitiers_gps ADD COLUMN operateur_sim VARCHAR(50) AFTER numero_sim');
            console.log('✅ Colonne operateur_sim ajoutée.');
        } catch (e) {
            if (e.code === 'ER_DUP_COLUMN_NAMES') console.log('ℹ️ Colonne operateur_sim existe déjà.');
            else throw e;
        }

        console.log('🚀 Base de données à jour !');
    } catch (err) {
        console.error('❌ Erreur lors de la mise à jour :', err.message);
    } finally {
        if (conn) await conn.end();
    }
}

updateTable();
