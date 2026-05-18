
const mysql = require('mysql2/promise');
require('dotenv').config();

const cfg = {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'GeoBus_DB',
};

async function checkUsers() {
    let conn;
    try {
        conn = await mysql.createConnection(cfg);
        const [rows] = await conn.execute('SELECT email, role FROM utilisateurs');
        console.log('\n--- Liste des utilisateurs en Base de Donnée ---');
        console.table(rows);
    } catch (err) {
        console.error('Erreur :', err.message);
    } finally {
        if (conn) await conn.end();
    }
}
checkUsers();
