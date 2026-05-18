'use strict';

const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: 'salma',
  database: 'GeoBus_DB',
  port: 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

async function fillDynamicVitals() {
  console.log('🚜 TRUNCATING old data...');
  const conn = await pool.getConnection();

  try {
    // 1. Clean slate
    await conn.execute('SET FOREIGN_KEY_CHECKS = 0');
    await conn.execute('TRUNCATE TABLE historique_trajets');
    await conn.execute('SET FOREIGN_KEY_CHECKS = 1');
    console.log('✨ Table is fresh and clean.');

    const lines = ['Ligne 05 (Centre)', 'Ligne 12 (Marsa)', 'Ligne 10 (Ariana)', 'Ligne 01 (Ezzahra)', 'Ligne 18 (Bardo)'];
    const destinations = ['Terminus Centre', 'Terminus Nord', 'Gare Centrale', 'Station Marine', 'Passage'];
    const busIds = [1, 2, 3, 4, 5];

    console.log('🚀 Injecting 6 months of REALISTIC traffic data...');

    // Inject over 180 days
    for (let i = 0; i < 180; i++) {
        const dateBase = new Date();
        dateBase.setDate(dateBase.getDate() - i);
        
        // 12 random trips per day
        for (let j = 0; j < 12; j++) {
            const idBus = busIds[Math.floor(Math.random() * busIds.length)];
            const line = lines[Math.floor(Math.random() * lines.length)];
            const dest = destinations[Math.floor(Math.random() * destinations.length)];
            
            // Random hour between 06:00 and 22:00
            const hour = Math.floor(Math.random() * (22 - 6 + 1)) + 6;
            const minute = Math.floor(Math.random() * 60);
            
            const hPrev = new Date(dateBase);
            hPrev.setHours(hour, minute, 0); 
            
            // Delay logic: 70% punctual (0-5 min), 20% delayed (5-15 min), 10% critical (15-40 min)
            let delayMod = Math.random();
            let delay = 0;
            if (delayMod > 0.9) delay = Math.floor(Math.random() * 25) + 15; // Critical
            else if (delayMod > 0.7) delay = Math.floor(Math.random() * 10) + 5; // Delayed
            else delay = Math.floor(Math.random() * 6) - 2; // Punctual or early
            
            const hReel = new Date(hPrev);
            hReel.setMinutes(hPrev.getMinutes() + delay);
            
            const passengers = Math.floor(Math.random() * 60) + 10;

            await conn.execute(
                'INSERT INTO historique_trajets (id_bus, ligne, destination, heure_prevue, heure_reelle, passagers_estimes) VALUES (?, ?, ?, ?, ?, ?)',
                [idBus, line, dest, hPrev, hReel, passengers]
            );
        }
    }

    console.log('✅ Success! 2160 realistic trips generated across 6 months.');
  } catch (err) {
    console.error('❌ Error generating dynamic data:', err.message);
  } finally {
    conn.release();
    process.exit(0);
  }
}

fillDynamicVitals();
