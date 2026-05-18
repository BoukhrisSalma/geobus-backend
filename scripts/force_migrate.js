const mysql = require('mysql2/promise');
require('dotenv').config();

async function migrate() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'bus'
    });

    try {
        console.log('🛠️ Force updating type_alerte to VARCHAR(100)...');
        await connection.execute("ALTER TABLE alertes MODIFY COLUMN type_alerte VARCHAR(100) DEFAULT 'autre'");
        
        const [rows] = await connection.execute("DESCRIBE alertes");
        console.log('✅ New Schema:', JSON.stringify(rows.find(r => r.Field === 'type_alerte'), null, 2));
        
        await connection.end();
        process.exit(0);
    } catch (e) {
        console.error('❌ Migration failed:', e.message);
        await connection.end();
        process.exit(1);
    }
}

migrate();
