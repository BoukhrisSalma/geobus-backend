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
        const [cols] = await conn.execute('DESCRIBE trajets');
        cols.forEach(c => {
            console.log(`${c.Field} | ${c.Type}`);
        });
    } catch (err) {
        console.error(err);
    } finally {
        if (conn) await conn.end();
    }
})();
