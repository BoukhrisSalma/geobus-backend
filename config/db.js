'use strict';

/**
 * config/db.js
 * MySQL connection pool using mysql2/promise.
 * All credentials are loaded from environment variables – never hardcoded.
 */

const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT, 10) || 3307,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT, 10) || 10,
  waitForConnections: true,
  queueLimit: 0,
  // Return dates as strings instead of JS Date objects (avoids timezone confusion)
  dateStrings: true,
});

/**
 * Verifies the pool can reach the database on startup.
 * Throws on failure so the process exits early with a clear message.
 */
async function testConnection() {
  let conn;
  try {
    conn = await pool.getConnection();
    console.log('[DB] MySQL connection pool established successfully.');
  } catch (err) {
    console.error('[DB] Unable to connect to MySQL:', err.message);
    throw err;
  } finally {
    if (conn) conn.release();
  }
}

module.exports = { pool, testConnection };
