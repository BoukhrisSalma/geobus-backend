const mysql = require('mysql2/promise');
require('dotenv').config();

async function addBus10() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || 'salma',
        database: process.env.DB_NAME || 'GeoBus_DB',
        port: process.env.DB_PORT || 3306
    });

    try {
        console.log('--- INITIALISATION BUS #10 ---');
        // On vérifie si le bus existe déjà
        const [rows] = await connection.execute('SELECT * FROM bus WHERE id_bus = 10');
        
        if (rows.length === 0) {
            await connection.execute(`
                INSERT INTO bus (id_bus, immatriculation, modele, capacite, statut) 
                VALUES (10, 'IA-TEST-10', 'Elite-Surveillance', 50, 'actif')
            `);
            console.log('✅ BUS #10 CRÉÉ AVEC SUCCÈS ! Vos tests IA vont maintenant fonctionner.');
        } else {
            console.log('ℹ️ Le Bus #10 existe déjà dans la base.');
        }
    } catch (err) {
        console.error('❌ Erreur lors de la création du bus :', err.message);
    } finally {
        await connection.end();
    }
}

addBus10();
