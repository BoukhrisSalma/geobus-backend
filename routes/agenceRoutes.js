'use strict';

const { Router } = require('express');
const ctrl = require('../controllers/agenceController');
const auth = require('../middlewares/authMiddleware');
const role = require('../middlewares/roleMiddleware');

const router = Router();

router.use(auth, role('super_admin'));

router.get('/', ctrl.getAllAgences);
router.post('/', ctrl.createAgence);
router.put('/:id', ctrl.updateAgence);
router.delete('/:id', ctrl.deleteAgence);

module.exports = router;
