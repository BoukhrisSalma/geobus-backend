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
        const tableNames = tables.map(r => r[tableKey]);

        for (const table of tableNames) {
            console.log(`\n--- TABLE: ${table} ---`);
            const [cols] = await conn.execute(`DESCRIBE ${table}`);
            cols.forEach(c => {
                console.log(`${c.Field} | ${c.Type} | ${c.Null} | ${c.Key} | ${c.Default}`);
            });
        }
    } catch (err) {
        console.error(err);
    } finally {
        if (conn) await conn.end();
    }
})();
