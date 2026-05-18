'use strict';
const mysql = require('mysql2/promise');
require('dotenv').config();

async function seed() {
    const connection = await mysql.createConnection({
        host: '127.0.0.1',
        user: 'root',
        password: 'salma',
        database: 'GeoBus_DB',
        port: 3306
    });

    console.log('Connected to MySQL.');

    const rules = [
        { nom: 'Vitesse Excessive', seuil: '80', unite: 'km/h', type: 'danger' },
        { nom: 'Sortie de Zone (Geofencing)', seuil: '500', unite: 'mètres', type: 'danger' },
        { nom: 'Retard Prolongé', seuil: '15', unite: 'minutes', type: 'warning' },
        { nom: 'Inactivité Driver', seuil: '10', unite: 'minutes', type: 'info' }
    ];

    for (const rule of rules) {
        await connection.execute(
            'INSERT IGNORE INTO regles_securite (nom_regle, seuil, unite, type_alerte) VALUES (?, ?, ?, ?)',
            [rule.nom, rule.seuil, rule.unite, rule.type]
        );
    }

    console.log('✅ Security rules seeded successfully.');
    await connection.end();
}

seed().catch(console.error);
