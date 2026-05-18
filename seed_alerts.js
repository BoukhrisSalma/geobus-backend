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

async function seedAlerts() {
  console.log('🚜 Clean seed for Alerts (No Emojis alignment)...');
  const conn = await pool.getConnection();

  try {
    const busIds = [1, 4, 5, 6];
    
    await conn.execute('SET FOREIGN_KEY_CHECKS = 0');
    await conn.execute('TRUNCATE TABLE alertes');
    await conn.execute('SET FOREIGN_KEY_CHECKS = 1');
    console.log('✨ Table alertes is fresh.');

    const alerts = [
      { type: 'autre', g: 'elevee', desc: 'ALERTE VITESSE : Excès détecté (85km/h) sur l\'Avenue Bourguiba.' },
      { type: 'autre', g: 'elevee', desc: 'SOMNOLENCE : Signes de fatigue extrême détectés par Capteur IoT.' },
      { type: 'retard', g: 'moyenne', desc: 'RETARD CRITIQUE : +15 min sur la ligne vers Tunis.' },
      { type: 'sortie_zone', g: 'elevee', desc: 'GEOFENCING : Sortie de zone non autorisée détectée.' },
      { type: 'arret_prolonge', g: 'elevee', desc: 'ARRÊT PROLONGÉ : Bus immobile depuis 20 min.' },
      { type: 'autre', g: 'moyenne', desc: 'INFRACTION : Dépassement de vitesse autorisé (55km/h).' },
      { type: 'autre', g: 'elevee', desc: 'CRITIQUE : Fatigue confirmée par IA Fatigue Detector.' },
      { type: 'retard', g: 'moyenne', desc: 'RETARD : Saturation trafic urbain (Aouina).' },
      { type: 'autre', g: 'elevee', desc: 'VITESSE : Conduite dangereuse (>100km/h).' },
      { type: 'autre', g: 'faible', desc: 'INFO : Changement de conducteur opéré au Bus.' }
    ];

    console.log('🚀 Injecting 10 alerts without emojis...');

    for (let alert of alerts) {
        const idBus = busIds[Math.floor(Math.random() * busIds.length)];
        const date = new Date();
        date.setMinutes(date.getMinutes() - Math.floor(Math.random() * 500));
        
        await conn.execute(
            'INSERT INTO alertes (id_bus, type_alerte, gravite, description, date_heure, est_lue) VALUES (?, ?, ?, ?, ?, ?)',
            [idBus, alert.type, alert.g, alert.desc, date, 0]
        );
    }

    console.log('✅ Success! 10 alerts injected properly.');
  } catch (err) {
    console.error('❌ Seed Error:', err.message);
  } finally {
    conn.release();
    process.exit(0);
  }
}

seedAlerts();
