const mysql = require('mysql2/promise');
require('dotenv').config();

async function createBus10() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || 'salma',
        database: process.env.DB_NAME || 'GeoBus_DB',
        port: process.env.DB_PORT || 3306
    });

    try {
        console.log('--- CRÉATION BUS #10 (Audit Final) ---');
        await connection.execute(`
            INSERT INTO bus (id_bus, immatriculation, capacite, modele) 
            VALUES (10, 'IA-TEST-10', 50, 'Elite-AI-Monitoring')
            ON DUPLICATE KEY UPDATE immatriculation='IA-TEST-10'
        `);
        console.log('✅ BUS #10 DÉPLOIE AVEC SUCCÈS ! Votre IA peut maintenant parler au site.');
    } catch (err) {
        console.error('❌ Error creating bus:', err.message);
    } finally {
        await connection.end();
    }
}

createBus10();
