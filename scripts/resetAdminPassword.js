
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const cfg = {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'GeoBus_DB',
};

async function resetAdmin() {
    let conn;
    try {
        conn = await mysql.createConnection(cfg);
        const password = 'AdminAgence@2025!';
        const hash = await bcrypt.hash(password, 12);
        
        await conn.execute(
            'UPDATE utilisateurs SET mot_de_passe = ? WHERE email = ?',
            [hash, 'admin@geobus.io']
        );
        
        console.log('✅ Mot de passe réinitialisé pour admin@geobus.io');
        console.log('Utilisez : AdminAgence@2025!');
    } catch (err) {
        console.error('Erreur :', err.message);
    } finally {
        if (conn) await conn.end();
    }
}
resetAdmin();
