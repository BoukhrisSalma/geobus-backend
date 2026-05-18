'use strict';

const express = require('express');
const router = express.Router();
const trajetController = require('../controllers/trajetController');
// const { authenticate, authorize } = require('../middlewares/auth'); // If needed

router.get('/retards', trajetController.getRetards);
router.get('/', trajetController.getAll);
router.post('/', trajetController.create);
router.put('/:id', trajetController.update);
router.delete('/:id', trajetController.delete);

module.exports = router;
