const express = require('express');
const router = express.Router();
const donationController = require('../controllers/donationController');
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');

// All routes are protected
router.post('/', auth, upload.single('image'), donationController.createDonation);
router.get('/', auth, donationController.getAllDonations);
router.get('/my-donations', auth, donationController.getMyDonations);
router.get('/:id', auth, donationController.getDonationById);
router.put('/:id', auth, donationController.updateDonation);
router.delete('/:id', auth, donationController.deleteDonation);

module.exports = router;
