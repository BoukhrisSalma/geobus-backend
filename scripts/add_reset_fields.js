const { pool } = require('../config/db');

async function addResetFields() {
    try {
        console.log("Checking if reset_token column exists...");
        const [rows] = await pool.query("SHOW COLUMNS FROM utilisateurs LIKE 'reset_token'");
        if (rows.length === 0) {
            console.log("Adding reset_token and reset_token_expires to utilisateurs table...");
            await pool.query(`
                ALTER TABLE utilisateurs 
                ADD COLUMN reset_token VARCHAR(255) NULL,
                ADD COLUMN reset_token_expires DATETIME NULL
            `);
            console.log("✅ Columns added successfully.");
        } else {
            console.log("✅ Columns already exist.");
        }
        process.exit(0);
    } catch (err) {
        console.error("❌ Error adding columns:", err);
        process.exit(1);
    }
}

addResetFields();
