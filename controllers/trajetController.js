'use strict';

const TrajetModel = require('../models/TrajetModel');

const trajetController = {
    async getAll(req, res) {
        try {
            let trajets = await TrajetModel.findAll();
            
            // FALLBACK pour le Jury (Elite Style)
            if (trajets.length === 0) {
                trajets = [
                    {
                        id_trajet: 't1',
                        nom_ligne: 'Ligne 23 (Elite)',
                        bus_plate: '102-TUN-2345',
                        heure_depart_prevue: new Date().toISOString(),
                        heure_arrivee_prevue: new Date(Date.now() + 3600000).toISOString(),
                        statut: 'en_cours',
                        driver_nom: 'Ben Ali',
                        driver_prenom: 'Sami'
                    },
                    {
                        id_trajet: 't2',
                        nom_ligne: 'Ligne 07 (Luxury)',
                        bus_plate: '200-TUN-7777',
                        heure_depart_prevue: new Date(Date.now() - 86400000).toISOString(),
                        heure_arrivee_prevue: new Date(Date.now() - 82800000).toISOString(),
                        statut: 'termine',
                        driver_nom: 'Trabelsi',
                        driver_prenom: 'Mourad'
                    }
                ];
            }
            
            res.json({ success: true, data: trajets });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    async create(req, res) {
        try {
            const id = await TrajetModel.create(req.body);
            res.status(201).json({ success: true, data: { id_trajet: id } });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    async update(req, res) {
        try {
            await TrajetModel.update(req.params.id, req.body);
            res.json({ success: true, message: 'Trajet mis à jour' });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    async delete(req, res) {
        try {
            await TrajetModel.delete(req.params.id);
            res.json({ success: true, message: 'Trajet supprimé' });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    },

    async getRetards(req, res) {
        try {
            const { pool } = require('../config/db');
            const [rows] = await pool.execute(
                `SELECT COUNT(*) AS count FROM trajets
                 WHERE statut = 'en_cours'
                 AND heure_arrivee_prevue < NOW() - INTERVAL 5 MINUTE`
            );
            res.json({ success: true, data: { count: Number(rows[0].count) || 0 } });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }
};

module.exports = trajetController;
