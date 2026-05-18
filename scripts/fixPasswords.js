'use strict';
require('dotenv').config();
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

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

        const salt = await bcrypt.genSalt(10);
        const hash = await bcrypt.hash('admin123', salt);

        console.log('Updating passwords to admin123...');

        const [res] = await conn.execute(
            `UPDATE utilisateurs SET mot_de_passe = ?`,
            [hash]
        );

        console.log(`Updated ${res.affectedRows} users.`);
    } catch (err) {
        console.error(err);
    } finally {
        if (conn) await conn.end();
    }
})();
