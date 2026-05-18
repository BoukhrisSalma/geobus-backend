'use strict';

const { Router } = require('express');
const ctrl = require('../controllers/aiController');

const router = Router();

/**
 * @route   POST /api/v1/ai/chat
 * @desc    Get AI response for chatbot
 * @access  Public (no JWT required — assistant accessible to all users)
 */
router.post('/chat', ctrl.chat);

module.exports = router;
