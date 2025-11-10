const express = require('express');
const router = express.Router();
const requestController = require('../controllers/requestController');
const auth = require('../middleware/auth');

// All routes are protected
router.post('/', auth, requestController.createRequest);
router.get('/my-requests', auth, requestController.getMyRequests);
router.get('/donation/:donationId', auth, requestController.getRequestsForDonation);
router.put('/:id/accept', auth, requestController.acceptRequest);
router.put('/:id/decline', auth, requestController.declineRequest);

module.exports = router;
