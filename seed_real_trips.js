const mysql = require('mysql2/promise');
require('dotenv').config();

async function seed() {
    console.log('🚀 [START] Nettoyage et injection des trajets du jour...');
    
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
    });

    try {
        const now = new Date();
        const todayStr = now.toISOString().split('T')[0];

        // 1. Supprimer les trajets existants pour aujourd'hui pour repartir à zéro
        await connection.execute("DELETE FROM trajets WHERE DATE(heure_depart_prevue) = ?", [todayStr]);
        console.log('🗑️ Anciens trajets du jour supprimés.');

        // 2. Définir les nouveaux trajets (avec des IDs conducteurs qui existent : 1, 3, 4)
        const trips = [
            { ligne: 'Ligne 12 (Marsa - Tunis)', bus: 10, cond: 1, offset: -1 },
            { ligne: 'Ligne 5 (Ariana - Centre)', bus: 1, cond: 3, offset: 0 },
            { ligne: 'Ligne 18 (Gammarth - Tunis)', bus: 6, cond: 4, offset: 1 }
        ];

        for (const t of trips) {
            // Création de dates réalistes autour de l'heure actuelle
            const dep = new Date(now.getTime() + (t.offset * 3600000));
            const arr = new Date(dep.getTime() + 7200000); // +2 heures

            await connection.execute(
                `INSERT INTO trajets 
                (nom_ligne, id_bus, id_conducteur, heure_depart_prevue, heure_arrivee_prevue, statut, arret_depart, arret_arrivee) 
                VALUES (?, ?, ?, ?, ?, 'en_cours', 'Station A', 'Station B')`,
                [t.ligne, t.bus, t.cond, dep, arr]
            );
            console.log(`✅ Trajet inséré : ${t.ligne} (Bus #${t.bus})`);
        }

        console.log('✨ [FINISH] Base de données mise à jour avec succès !');
    } catch (err) {
        console.error('❌ [CRASH] Erreur lors de l\'insertion :', err);
    } finally {
        await connection.end();
        process.exit(0);
    }
}

seed();
