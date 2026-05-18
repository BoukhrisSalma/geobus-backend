'use strict';

const AgenceModel = require('../models/AgenceModel');

const getAllAgences = async (req, res, next) => {
    try {
        const agences = await AgenceModel.findAll();
        res.json({ success: true, data: agences });
    } catch (err) { next(err); }
};

const createAgence = async (req, res, next) => {
    try {
        const { nom_agence, nom_gerant, email, region, statut } = req.body;
        if (!nom_agence || !nom_gerant || !email) {
            return res.status(400).json({ success: false, message: 'Nom agence, gérant et email requis.' });
        }
        const id = await AgenceModel.create({ nom_agence, nom_gerant, email, region, statut });
        res.status(201).json({ success: true, message: '✅ Agence créée avec succès', data: { id_agence: id } });
    } catch (err) { next(err); }
};

const updateAgence = async (req, res, next) => {
    try {
        const { id } = req.params;
        await AgenceModel.update(id, req.body);
        res.json({ success: true, message: 'Agence mise à jour.' });
    } catch (err) { next(err); }
};

const deleteAgence = async (req, res, next) => {
    try {
        const { id } = req.params;
        await AgenceModel.delete(id);
        res.json({ success: true, message: 'Agence supprimée.' });
    } catch (err) { next(err); }
};

module.exports = { getAllAgences, createAgence, updateAgence, deleteAgence };
