'use strict';
require('dotenv').config();
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

const cfg = {
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    multipleStatements: true // Crucial for multi-query files
};

(async () => {
    console.log('🔄 Rafraîchissement de la base de données GeoBus_DB...');
    let conn;
    try {
        conn = await mysql.createConnection(cfg);
        const sqlPath = path.join(__dirname, 'refresh_db.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');

        // Split by semicolon but be careful about comments/newlines
        // Actually, with multipleStatements: true, we can just run the whole thing
        await conn.query(sql);

        console.log('✅ Base de données mise à jour avec succès :');
        console.log('   - Nouveaux attributs ajoutés (annee, maintenance, photo_url, emails, etc.)');
        console.log('   - Anciennes données supprimées');
        console.log('   - Nouvelles données compatibles injectées (Tunis, Marsa, Ariana...)');

    } catch (err) {
        console.error('❌ Erreur lors du rafraîchissement :', err.message);
        if (err.message.includes('Duplicate column name')) {
            console.log('⚠️  Remarque : Certains attributs existent peut-être déjà. Le script a tenté de les ajouter à nouveau.');
        }
    } finally {
        if (conn) await conn.end();
    }
})();
