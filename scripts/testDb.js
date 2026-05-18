'use strict';
/**
 * scripts/testDb.js
 * Quick diagnostic: verifies MySQL connectivity, lists all tables,
 * and checks that the `utilisateurs` table has the expected columns.
 * Run with:  node scripts/testDb.js
 */

require('dotenv').config();
const mysql = require('mysql2/promise');

const cfg = {
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
};

console.log('\n──────────────────────────────────────────────');
console.log('  GeoBus – MySQL Connection Diagnostic');
console.log('──────────────────────────────────────────────');
console.log(`  Host     : ${cfg.host}:${cfg.port}`);
console.log(`  User     : ${cfg.user}`);
console.log(`  Database : ${cfg.database}`);
console.log('──────────────────────────────────────────────\n');

(async () => {
    let conn;
    try {
        // ── 1. Connect ──────────────────────────────────────────────────────────
        conn = await mysql.createConnection(cfg);
        console.log('✅  Connected to MySQL successfully.\n');

        // ── 2. Server version ───────────────────────────────────────────────────
        const [[{ version }]] = await conn.execute('SELECT VERSION() AS version');
        console.log(`📋  MySQL Server Version : ${version}`);

        // ── 3. List all tables in the database ──────────────────────────────────
        const [tables] = await conn.execute('SHOW TABLES');

        // On Windows, MySQL lowercases the DB name in the result key regardless of
        // how the DB was created, so we resolve the key dynamically.
        const tableKey = tables.length ? Object.keys(tables[0])[0] : null;
        const tableNames = tableKey ? tables.map(r => r[tableKey]) : [];

        console.log(`\n📂  Tables found in [${cfg.database}] (${tableNames.length} total):`);
        if (tableNames.length === 0) {
            console.log('    (no tables yet)');
        } else {
            tableNames.forEach(t => console.log(`    • ${t}`));
        }

        // ── 4. Check utilisateurs table structure ────────────────────────────────
        if (tableNames.includes('utilisateurs')) {
            console.log('\n🔍  Checking `utilisateurs` table structure...');
            const [columns] = await conn.execute('DESCRIBE utilisateurs');
            console.log('\n    Column              | Type                         | Null | Key | Default');
            console.log('    ' + '-'.repeat(80));
            columns.forEach(c => {
                const col = (c.Field || '').padEnd(20);
                const type = (c.Type || '').padEnd(29);
                const nullVal = (c.Null || '').padEnd(5);
                const key = (c.Key || '').padEnd(4);
                const def = c.Default != null ? c.Default : 'NULL';
                console.log(`    ${col}| ${type}| ${nullVal}| ${key}| ${def}`);
            });

            // ── 5. Row count ──────────────────────────────────────────────────────
            const [[{ cnt }]] = await conn.execute('SELECT COUNT(*) AS cnt FROM utilisateurs');
            console.log(`\n👥  Current row count in utilisateurs: ${cnt}`);
        } else {
            console.warn('\n⚠️   Table `utilisateurs` NOT found! Have you run your schema migrations?');
        }

        // ── 6. Check other expected GeoBus tables ────────────────────────────────
        const expected = ['conducteurs', 'boitiers_gps', 'bus', 'lignes', 'arrets', 'trajets', 'positions_gps', 'alertes'];
        const missing = expected.filter(t => !tableNames.includes(t));
        const present = expected.filter(t => tableNames.includes(t));

        console.log('\n🗺️   GeoBus schema table check:');
        present.forEach(t => console.log(`    ✅  ${t}`));
        missing.forEach(t => console.log(`    ❌  ${t}  (missing – needs migration)`));

        console.log('\n──────────────────────────────────────────────');
        if (missing.length === 0) {
            console.log('🎉  All expected tables are present. Database is ready!');
        } else {
            console.log(`⚠️   ${missing.length} table(s) missing – run your schema SQL to create them.`);
        }
        console.log('──────────────────────────────────────────────\n');

    } catch (err) {
        console.error('\n❌  Connection FAILED:', err.message);
        console.error('\nPossible causes:');
        console.error('  • Wrong DB_USER or DB_PASSWORD in .env');
        console.error('  • MySQL service is not running');
        console.error('  • DB_NAME does not exist yet (run: CREATE DATABASE GeoBus_DB;)');
        console.error('  • MySQL is not listening on DB_HOST:DB_PORT\n');
        process.exit(1);
    } finally {
        if (conn) await conn.end();
    }
})();
