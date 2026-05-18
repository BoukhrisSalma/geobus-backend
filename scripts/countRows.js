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
        const [tables] = await conn.execute('SHOW TABLES');
        const tableKey = Object.keys(tables[0])[0];
        for (const r of tables) {
            const t = r[tableKey];
            const [[{ count }]] = await conn.execute(`SELECT COUNT(*) as count FROM ${t}`);
            console.log(`${t}: ${count} rows`);
        }
    } catch (err) {
        console.error(err);
    } finally {
        if (conn) await conn.end();
    }
})();
