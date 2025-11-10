const express = require('express');
const router = express.Router();
const historyController = require('../controllers/historyController');
const auth = require('../middleware/auth');

// All routes are protected
router.get('/', auth, historyController.getHistory);
router.get('/stats', auth, historyController.getStats);

module.exports = router;
