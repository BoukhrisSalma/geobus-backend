const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkBusSchema() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || 'salma',
        database: process.env.DB_NAME || 'GeoBus_DB',
        port: process.env.DB_PORT || 3306
    });

    try {
        const [columns] = await connection.execute('DESCRIBE bus');
        console.log('--- BUS TABLE SCHEMA ---');
        console.log(columns.map(c => c.Field));
    } catch (err) {
        console.error('❌ Error checking schema:', err.message);
    } finally {
        await connection.end();
    }
}

checkBusSchema();
