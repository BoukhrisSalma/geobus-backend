'use strict';
const mysql = require('mysql2/promise');
require('dotenv').config();

async function initBI() {
    const connection = await mysql.createConnection({
        host: '127.0.0.1',
        user: 'root',
        password: 'salma',
        database: 'GeoBus_DB',
        port: 3306
    });

    console.log('Connected to MySQL.');

    // 1. Create table
    await connection.execute(`
        CREATE TABLE IF NOT EXISTS historique_trajets (
            id_historique INT PRIMARY KEY AUTO_INCREMENT,
            id_bus INT,
            ligne VARCHAR(50),
            destination VARCHAR(100),
            heure_prevue DATETIME,
            heure_reelle DATETIME,
            passagers_estimes INT
        )
    `);

    // 2. Clear existing (for fresh start)
    await connection.execute('DELETE FROM historique_trajets');

    // 3. Seed with realistic data
    const lines = [
        { name: 'Ligne 12 (Marsa)', dest: 'La Marsa Plage' },
        { name: 'Ligne 05 (Centre)', dest: 'Passage' },
        { name: 'Ligne 10 (Ariana)', dest: 'Terminus Ariana' },
        { name: 'Ligne 02 (Tunis)', dest: 'Avenue Bourguiba' }
    ];

    // Seed 100 trips for a good BI demo
    for (let i = 1; i <= 100; i++) {
        const line = lines[Math.floor(Math.random() * lines.length)];
        const date = new Date();
        date.setDate(date.getDate() - Math.floor(i / 10)); // Distribute across past 10 days
        
        const hPrev = new Date(date);
        hPrev.setHours(8 + Math.floor(Math.random() * 12), Math.floor(Math.random() * 60));
        
        // Randomly simulate delays (30% delayed)
        const isDelayed = Math.random() < 0.3;
        const hReel = new Date(hPrev);
        if (isDelayed) {
            hReel.setMinutes(hReel.getMinutes() + 5 + Math.floor(Math.random() * 25)); // 5-30 min delay
        } else {
            hReel.setMinutes(hReel.getMinutes() - Math.floor(Math.random() * 5)); // 0-5 min early
        }

        await connection.execute(
            'INSERT INTO historique_trajets (id_bus, ligne, destination, heure_prevue, heure_reelle, passagers_estimes) VALUES (?, ?, ?, ?, ?, ?)',
            [1 + (i % 6), line.name, line.dest, hPrev, hReel, 40 + Math.floor(Math.random() * 40)]
        );
    }

    console.log('✅ BI History table created and seeded with 100 trips.');
    await connection.end();
}

initBI().catch(console.error);
