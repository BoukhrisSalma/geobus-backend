'use strict';

/**
 * routes/gpsRoutes.js
 * Base: /api/v1/gps
 * All routes require JWT + super_admin role.
 */

const { Router } = require('express');
const ctrl = require('../controllers/gpsController');
const auth = require('../middlewares/authMiddleware');
const role = require('../middlewares/roleMiddleware');

const router = Router();

// POST   /api/v1/gps/track          – receive live GPS tracking data (no auth — IoT)
router.post('/track', ctrl.trackGps);

// GET    /api/v1/gps/vitesse-moyenne – average speed for admin dashboard
router.get('/vitesse-moyenne', auth, role('admin', 'super_admin'), ctrl.getVitesseMoyenne);

// All GPS management routes require JWT + super_admin
router.use(auth, role('super_admin'));

// GET    /api/v1/gps          – list all GPS trackers
router.get('/', ctrl.getAllGps);

// GET    /api/v1/gps/:id      – get one GPS tracker
router.get('/:id', ctrl.getGpsById);

// POST   /api/v1/gps          – create GPS tracker
router.post('/', ctrl.createGps);

// PUT    /api/v1/gps/:id      – update GPS tracker
router.put('/:id', ctrl.updateGps);

// DELETE /api/v1/gps/:id      – delete GPS tracker
router.delete('/:id', ctrl.deleteGps);

module.exports = router;
