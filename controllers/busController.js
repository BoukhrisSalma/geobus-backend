'use strict';

/**
 * controllers/busController.js
 * CRUD for bus.
 */

const BusModel = require('../models/BusModel');

// GET /api/v1/bus
const getAll = async (req, res, next) => {
    try {
        const data = await BusModel.findAll();
        res.json({ success: true, data });
    } catch (err) { next(err); }
};

// GET /api/v1/bus/:id
const getById = async (req, res, next) => {
    try {
        const bus = await BusModel.findById(req.params.id);
        if (!bus) return res.status(404).json({ success: false, message: 'Bus not found.' });
        res.json({ success: true, data: bus });
    } catch (err) { next(err); }
};

// POST /api/v1/bus
const create = async (req, res, next) => {
    try {
        const { immatriculation, capacite, modele, annee_fabrication, derniere_maintenance, id_gps, photo_url } = req.body;
        if (!immatriculation) {
            return res.status(400).json({ success: false, message: 'immatriculation is required.' });
        }
        // Duplicate plate check
        const existing = await BusModel.findByImmatriculation(immatriculation);
        if (existing) return res.status(409).json({ success: false, message: 'immatriculation already exists.' });

        const id = await BusModel.create({ immatriculation, capacite, modele, annee_fabrication, derniere_maintenance, id_gps, photo_url });
        res.status(201).json({ success: true, message: 'Bus created.', data: { id_bus: id } });
    } catch (err) {
        console.error('[BUS CREATE ERROR]', err.message);
        next(err);
    }
};

// PUT /api/v1/bus/:id
const update = async (req, res, next) => {
    try {
        const affected = await BusModel.update(req.params.id, req.body);
        if (affected === 0) return res.status(404).json({ success: false, message: 'Bus not found.' });
        res.json({ success: true, message: 'Bus updated.' });
    } catch (err) { next(err); }
};

// DELETE /api/v1/bus/:id
const remove = async (req, res, next) => {
    try {
        const affected = await BusModel.delete(req.params.id);
        if (affected === 0) return res.status(404).json({ success: false, message: 'Bus not found.' });
        res.json({ success: true, message: 'Bus deleted.' });
    } catch (err) { next(err); }
};

// GET /api/v1/buses/actifs — count buses with an active trajet
const countActifs = async (req, res, next) => {
    try {
        const { pool } = require('../config/db');
        const [rows] = await pool.execute(
            `SELECT COUNT(DISTINCT id_bus) AS count FROM trajets WHERE statut = 'en_cours'`
        );
        res.json({ success: true, data: { count: Number(rows[0].count) || 0 } });
    } catch (err) { next(err); }
};

// GET /api/v1/bus/active
const getActiveBuses = async (req, res, next) => {
    try {
        const { pool } = require('../config/db');
        const [rows] = await pool.execute(`
            SELECT b.id_bus, b.immatriculation, t.statut, t.nom_ligne
            FROM bus b
            JOIN trajets t ON b.id_bus = t.id_bus
            WHERE t.statut = 'en_cours'
        `);
        res.json({ success: true, data: rows });
    } catch (err) { next(err); }
};


module.exports = { getAll, getById, create, update, remove, countActifs, getActiveBuses };
