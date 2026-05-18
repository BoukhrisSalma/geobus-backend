const { pool } = require('./config/db');

async function migrate() {
    try {
        console.log('🛠️ Updating type_alerte column...');
        // We change it to VARCHAR to avoid future truncation issues or a broader ENUM
        await pool.execute("ALTER TABLE alertes MODIFY COLUMN type_alerte VARCHAR(50) DEFAULT 'autre'");
        
        console.log('✅ Migration successful!');
        process.exit(0);
    } catch (e) {
        console.error('❌ Migration failed:', e.message);
        process.exit(1);
    }
}

migrate();
