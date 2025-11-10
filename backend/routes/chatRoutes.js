const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const auth = require('../middleware/auth');

// All routes are protected
router.get('/active', auth, chatController.getActiveChats);
router.get('/:donationId', auth, chatController.getChatMessages);
router.post('/', auth, chatController.sendMessage);
router.delete('/:donationId', auth, chatController.clearChat);

module.exports = router;
