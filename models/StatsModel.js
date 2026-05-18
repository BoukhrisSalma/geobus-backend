'use strict';

const { pool } = require('../config/db');

const StatsModel = {
  /**
   * Real SQL Punctuality with NULL safe logic
   */
  async getGlobalPunctuality(range = '7') {
    try {
        const days = parseInt(range) || 7;
        // Détermination de la date de référence (dernière entrée ou NOW)
        const [latest] = await pool.execute('SELECT MAX(heure_prevue) as max_date FROM historique_trajets');
        const refDate = (latest && latest[0]?.max_date) ? latest[0].max_date : new Date();
        
        const query = 'SELECT COUNT(*) as total, SUM(CASE WHEN heure_reelle <= heure_prevue THEN 1 ELSE 0 END) as punctual FROM historique_trajets WHERE heure_prevue >= DATE_SUB(?, INTERVAL ? DAY)';
        const [rows] = await pool.execute(query, [refDate, String(days)]);
        
        if (!rows || rows.length === 0) return 0;
        const total = Number(rows[0].total) || 0;
        const punctual = Number(rows[0].punctual) || 0;
        
        return total > 0 ? (punctual / total) * 100 : 0;
    } catch(e) {
        console.error('SQL Error (Punctuality):', e.message);
        return 0;
    }
  },

  /**
   * Delay Analysis by Line
   */
  async getDelayAnalysis(range = '7') {
    try {
        const days = parseInt(range) || 7;
        const [latest] = await pool.execute('SELECT MAX(heure_prevue) as max_date FROM historique_trajets');
        const refDate = (latest && latest[0]?.max_date) ? latest[0].max_date : new Date();

        // Jointure avec trajets pour s'assurer que les lignes sont celles de la base active (Sahel)
        const query = `
            SELECT h.ligne, COUNT(*) as total_retards, COALESCE(AVG(TIMESTAMPDIFF(MINUTE, h.heure_prevue, h.heure_reelle)), 0) as retard_moyen 
            FROM historique_trajets h
            LEFT JOIN trajets t ON h.ligne = t.nom_ligne
            WHERE h.heure_reelle > h.heure_prevue 
            AND h.heure_prevue >= DATE_SUB(?, INTERVAL ? DAY) 
            GROUP BY h.ligne 
            ORDER BY total_retards DESC 
            LIMIT 10`;
        const [rows] = await pool.execute(query, [refDate, String(days)]);
        return rows || [];
    } catch(e) {
        return [];
    }
  },

  /**
   * Paginated History Log - FIXED with raw numbers for LIMIT
   */
  async getTripHistory(limit = 10, offset = 0) {
    try {
        const l = Number(limit) || 10;
        const o = Number(offset) || 0;
        // Jointure robuste : On essaie via trajets, sinon on retombe sur l'id_bus direct de l'historique
        const query = `
            SELECT h.id_historique, h.id_bus, b.immatriculation, h.ligne, h.destination, h.heure_prevue, h.heure_reelle, 
            TIMESTAMPDIFF(MINUTE, h.heure_prevue, h.heure_reelle) as delta, h.passagers_estimes as passagers 
            FROM historique_trajets h 
            LEFT JOIN trajets t ON h.ligne = t.nom_ligne
            LEFT JOIN bus b ON (h.id_bus = b.id_bus OR t.id_bus = b.id_bus)
            ORDER BY h.id_historique DESC 
            LIMIT ${l} OFFSET ${o}`;
        const [rows] = await pool.query(query);
        return rows || [];
    } catch(e) {
        console.error('SQL Error (History):', e.message);
        return [];
    }
  },

  /**
   * Smart Multi-Resolution Aggregation
   */
  async getDailyStats(range = '7') {
    try {
        const days = parseInt(range) || 7;
        const [latest] = await pool.execute('SELECT MAX(heure_prevue) as max_date FROM historique_trajets');
        const refDate = (latest && latest[0]?.max_date) ? latest[0].max_date : new Date();

        if (days <= 7) {
            const query = 'SELECT DAYOFWEEK(heure_prevue) as dow, COUNT(*) as value FROM historique_trajets WHERE heure_prevue >= DATE_SUB(?, INTERVAL ? DAY) GROUP BY dow ORDER BY dow ASC';
            const [rows] = await pool.execute(query, [refDate, String(days)]);
            const dowMap = { 1: 'Dim', 2: 'Lun', 3: 'Mar', 4: 'Mer', 5: 'Jeu', 6: 'Ven', 7: 'Sam' };
            const fullWeek = [2, 3, 4, 5, 6, 7, 1].map(d => ({ label: dowMap[d], value: 0 }));
            if (rows) {
                rows.forEach(r => {
                    const item = fullWeek.find(f => f.label === dowMap[r.dow]);
                    if (item) item.value = Number(r.value);
                });
            }
            return fullWeek;
        } else if (days <= 31) {
            const query = 'SELECT DATE_FORMAT(heure_prevue, "%d/%m") as label, COUNT(*) as value FROM historique_trajets WHERE heure_prevue >= DATE_SUB(?, INTERVAL ? DAY) GROUP BY label ORDER BY MIN(heure_prevue) ASC';
            const [rows] = await pool.execute(query, [refDate, String(days)]);
            return rows || [];
        } else {
            const query = 'SELECT DATE_FORMAT(heure_prevue, "%b %Y") as label, COUNT(*) as value, MIN(heure_prevue) as sort_key FROM historique_trajets WHERE heure_prevue >= DATE_SUB(?, INTERVAL ? DAY) GROUP BY label ORDER BY sort_key ASC';
            const [rows] = await pool.execute(query, [refDate, String(days)]);
            return rows || [];
        }
    } catch(e) {
        return [];
    }
  }
};

module.exports = StatsModel;
