const { pool } = require('./config/db');

async function run() {
    try {
        console.log('🧹 Cleanup: Deleting vigilance=100% alerts...');
        await pool.execute("DELETE FROM alertes WHERE description LIKE '%100%%' OR description LIKE '%vigilance du conducteur à 100%%'");
        
        console.log('🛠️ Migration: Adding statut column to alertes...');
        try {
            await pool.execute("ALTER TABLE alertes ADD COLUMN statut ENUM('actif', 'resolu') DEFAULT 'actif' AFTER gravite");
        } catch (e) {
            console.log('Statut column already exists or error:', e.message);
        }

        console.log('✅ Done!');
        process.exit(0);
    } catch (err) {
        console.error('Error:', err);
        process.exit(1);
    }
}

run();
