
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const cfg = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'salma',
    database: process.env.DB_NAME || 'GeoBus_DB',
};

async function fixSalma() {
    let conn;
    try {
        conn = await mysql.createConnection(cfg);
        const hash = await bcrypt.hash('Salma14042004!', 12);
        await conn.execute(
            'UPDATE utilisateurs SET mot_de_passe = ? WHERE email = ?',
            [hash, 'boukhrissalma38@gmail.com']
        );
        console.log('✅ Compte Salma mis à jour.');
    } catch (err) { console.error(err); } finally { if (conn) await conn.end(); }
}
fixSalma();
