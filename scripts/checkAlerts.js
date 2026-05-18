'use strict';
require('dotenv').config();
const { pool } = require('../config/db');

(async () => {
    try {
        const [rows] = await pool.query('DESCRIBE alertes');
        console.table(rows);
    } catch (err) {
        console.error(err);
    } finally {
        process.exit(0);
    }
})();
