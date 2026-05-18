'use strict';

const express = require('express');
const router = express.Router();
const alertController = require('../controllers/alertController');

// Routes for alerts
router.get('/', alertController.getAllAlerts);
router.post('/drowsiness', alertController.receiveDrowsinessAlert);
router.delete('/clear-all', alertController.deleteAllAlerts);

// Rules management
router.get('/rules', alertController.getAllRules);
router.put('/rules/:id', alertController.updateRule);

module.exports = router;
