'use strict';

/**
 * routes/conducteurRoutes.js
 * Base: /api/v1/conducteurs
 */

const { Router } = require('express');
const ctrl = require('../controllers/conducteurController');
const auth = require('../middlewares/authMiddleware');
const role = require('../middlewares/roleMiddleware');

const router = Router();

router.use(auth);

// GET    /api/v1/conducteurs        – list all (admin+)
router.get('/', role('admin', 'super_admin'), ctrl.getAll);

// GET    /api/v1/conducteurs/:id    – get one (admin+)
router.get('/:id', role('admin', 'super_admin'), ctrl.getById);

// POST   /api/v1/conducteurs        – create (admin+)
router.post('/', role('admin', 'super_admin'), ctrl.create);

// PUT    /api/v1/conducteurs/:id    – update (admin+)
router.put('/:id', role('admin', 'super_admin'), ctrl.update);

// DELETE /api/v1/conducteurs/:id    – delete (admin/super_admin)
router.delete('/:id', role('admin', 'super_admin'), ctrl.remove);

module.exports = router;
