'use strict';
require('dotenv').config();
const mysql = require('mysql2/promise');

const cfg = {
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
};

(async () => {
    let conn;
    try {
        conn = await mysql.createConnection(cfg);
        console.log('--- trajets ---');
        const [cols] = await conn.execute('DESCRIBE trajets');
        console.table(cols);
    } catch (err) {
        console.error(err);
    } finally {
        if (conn) await conn.end();
    }
})();
