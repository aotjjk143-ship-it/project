const Donation = require('../models/Donation');
const User = require('../models/User');
const Notification = require('../models/Notification');
const Request = require('../models/Request');

// Create Donation
exports.createDonation = async (req, res) => {
  try {
    const { itemName, category, condition, quantity, description } = req.body;

    // Validate itemName to contain only letters and spaces
    const itemNameRegex = /^[a-zA-Z\s]+$/;
    if (!itemNameRegex.test(itemName)) {
      return res.status(400).json({ error: 'Item name must contain only letters and spaces' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'Image is required' });
    }

    const imageURL = '/uploads/' + req.file.filename;

    const donation = await Donation.create({
      donorId: req.userId,
      itemName,
      category,
      condition,
      quantity,
      description,
      imageURL
    });

    res.status(201).json({
      success: true,
      message: 'Donation posted successfully',
      donation
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get All Available Donations
exports.getAllDonations = async (req, res) => {
  try {
    const { category, search } = req.query;
    
    let query = {
      status: { $ne: 'Donated' } // Exclude donated items
    };
    
    if (category && category !== 'All') {
      query.category = category;
    }
    
    if (search) {
      query.itemName = { $regex: search, $options: 'i' };
    }

    const donations = await Donation.find(query)
      .populate('donorId', 'name address contactNumber email')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: donations.length,
      donations
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get Donation by ID
exports.getDonationById = async (req, res) => {
  try {
    const donation = await Donation.findById(req.params.id)
      .populate('donorId', 'name address contactNumber email');

    if (!donation) {
      return res.status(404).json({ error: 'Donation not found' });
    }

    // Check if current user has an accepted request for this donation
    let hasAcceptedRequest = false;
    if (donation.status === 'Donated' && donation.acceptedRequestId) {
      const acceptedRequest = await Request.findById(donation.acceptedRequestId);
      if (acceptedRequest && acceptedRequest.requesterId.toString() === req.userId.toString()) {
        hasAcceptedRequest = true;
      }
    }

    res.json({
      success: true,
      donation,
      hasAcceptedRequest
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get User's Donations
exports.getMyDonations = async (req, res) => {
  try {
    const donations = await Donation.find({ donorId: req.userId })
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: donations.length,
      donations
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Update Donation
exports.updateDonation = async (req, res) => {
  try {
    const donation = await Donation.findOne({
      _id: req.params.id,
      donorId: req.userId
    });

    if (!donation) {
      return res.status(404).json({ error: 'Donation not found or unauthorized' });
    }

    const { itemName, category, condition, quantity, description } = req.body;

    donation.itemName = itemName || donation.itemName;
    donation.category = category || donation.category;
    donation.condition = condition || donation.condition;
    donation.quantity = quantity || donation.quantity;
    donation.description = description || donation.description;

    await donation.save();

    res.json({
      success: true,
      message: 'Donation updated successfully',
      donation
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Delete Donation
exports.deleteDonation = async (req, res) => {
  try {
    const donation = await Donation.findOneAndDelete({
      _id: req.params.id,
      donorId: req.userId
    });

    if (!donation) {
      return res.status(404).json({ error: 'Donation not found or unauthorized' });
    }

    res.json({
      success: true,
      message: 'Donation deleted successfully'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
