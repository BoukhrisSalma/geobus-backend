'use strict';

/**
 * routes/busRoutes.js
 * Base: /api/v1/bus
 */

const { Router } = require('express');
const ctrl = require('../controllers/busController');
const auth = require('../middlewares/authMiddleware');
const role = require('../middlewares/roleMiddleware');

const router = Router();

router.use(auth);

// GET    /api/v1/bus/active – list real buses in active trajets
router.get('/active', role('admin', 'super_admin'), ctrl.getActiveBuses);

// GET    /api/v1/bus/actifs – count buses in active trajets (must be before /:id)
router.get('/actifs', role('admin', 'super_admin'), ctrl.countActifs);

// GET    /api/v1/bus        – list all buses (admin+)
router.get('/', role('admin', 'super_admin'), ctrl.getAll);

// GET    /api/v1/bus/:id    – get one bus (admin+)
router.get('/:id', role('admin', 'super_admin'), ctrl.getById);

// POST   /api/v1/bus        – add a new bus (admin+)
router.post('/', role('admin', 'super_admin'), ctrl.create);

// PUT    /api/v1/bus/:id    – update bus info (admin+)
router.put('/:id', role('admin', 'super_admin'), ctrl.update);

// DELETE /api/v1/bus/:id    – delete bus (admin/super_admin)
router.delete('/:id', role('admin', 'super_admin'), ctrl.remove);

module.exports = router;
