'use strict';

/**
 * controllers/conducteurController.js
 * CRUD for conducteurs.
 */

const ConducteurModel = require('../models/ConducteurModel');

// GET /api/v1/conducteurs
const getAll = async (req, res, next) => {
    try {
        const data = await ConducteurModel.findAll();
        res.json({ success: true, data });
    } catch (err) { next(err); }
};

// GET /api/v1/conducteurs/:id
const getById = async (req, res, next) => {
    try {
        const conducteur = await ConducteurModel.findById(req.params.id);
        if (!conducteur) return res.status(404).json({ success: false, message: 'Conducteur not found.' });
        res.json({ success: true, data: conducteur });
    } catch (err) { next(err); }
};

// POST /api/v1/conducteurs
const create = async (req, res, next) => {
    try {
        const { nom, prenom, email, telephone, numero_permis, photo_url, statut, date_recrutement } = req.body;
        if (!nom || !prenom || !numero_permis) {
            return res.status(400).json({ success: false, message: 'nom, prenom, numero_permis are required.' });
        }
        // Duplicate permis check
        const existing = await ConducteurModel.findByPermis(numero_permis);
        if (existing) return res.status(409).json({ success: false, message: 'numero_permis already exists.' });

        const id = await ConducteurModel.create({ nom, prenom, email, telephone, numero_permis, photo_url, statut, date_recrutement });
        res.status(201).json({ success: true, message: 'Conducteur created.', data: { id_conducteur: id } });
    } catch (err) { next(err); }
};

// PUT /api/v1/conducteurs/:id
const update = async (req, res, next) => {
    try {
        const affected = await ConducteurModel.update(req.params.id, req.body);
        if (affected === 0) return res.status(404).json({ success: false, message: 'Conducteur not found.' });
        res.json({ success: true, message: 'Conducteur updated.' });
    } catch (err) { next(err); }
};

// DELETE /api/v1/conducteurs/:id
const remove = async (req, res, next) => {
    try {
        const affected = await ConducteurModel.delete(req.params.id);
        if (affected === 0) return res.status(404).json({ success: false, message: 'Conducteur not found.' });
        res.json({ success: true, message: 'Conducteur deleted.' });
    } catch (err) { next(err); }
};

module.exports = { getAll, getById, create, update, remove };
