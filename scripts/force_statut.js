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
        console.log('🛠️ Adding statut column to alertes...');
        try {
            await connection.execute("ALTER TABLE alertes ADD COLUMN statut ENUM('actif', 'resolu') DEFAULT 'actif' AFTER gravite");
            console.log('✅ Column added!');
        } catch (err) {
            console.log('Info:', err.message);
        }
        
        await connection.end();
        process.exit(0);
    } catch (e) {
        console.error('❌ Migration failed:', e.message);
        await connection.end();
        process.exit(1);
    }
}

migrate();
