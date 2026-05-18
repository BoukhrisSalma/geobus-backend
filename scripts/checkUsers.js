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
        const [users] = await conn.execute('SELECT email, mot_de_passe FROM utilisateurs');
        console.log('Users in DB:', users);
    } catch (err) {
        console.error(err);
    } finally {
        if (conn) await conn.end();
    }
})();
