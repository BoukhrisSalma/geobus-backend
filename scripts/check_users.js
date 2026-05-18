const mysql = require('mysql2/promise');
require('dotenv').config();

async function check() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'bus'
    });

    try {
        const [rows] = await connection.execute("SELECT nom, prenom, email, role FROM utilisateurs");
        console.log(JSON.stringify(rows, null, 2));
        await connection.end();
        process.exit(0);
    } catch (e) {
        console.error(e);
        await connection.end();
        process.exit(1);
    }
}
check();
