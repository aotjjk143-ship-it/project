const Request = require('../models/Request');
const Donation = require('../models/Donation');
const Notification = require('../models/Notification');
const History = require('../models/History');

// Create Request
exports.createRequest = async (req, res) => {
  try {
    const { donationId, quantity, urgency, reason } = req.body;

    // Find donation
    const donation = await Donation.findById(donationId);
    if (!donation) {
      return res.status(404).json({ error: 'Donation not found' });
    }

    // Check if donation is available
    if (donation.status !== 'Available') {
      return res.status(400).json({ error: 'This donation is no longer available' });
    }

    // Check if user is not the donor
    if (donation.donorId.toString() === req.userId.toString()) {
      return res.status(400).json({ error: 'You cannot request your own donation' });
    }

    // Check if user already requested this item
    const existingRequest = await Request.findOne({
      donationId,
      requesterId: req.userId,
      status: 'Pending'
    });

    if (existingRequest) {
      return res.status(400).json({ error: 'You have already requested this item' });
    }

    // Create request
    const request = await Request.create({
      donationId,
      requesterId: req.userId,
      itemName: donation.itemName,
      quantity,
      category: donation.category,
      urgency,
      reason
    });

    // Update donation status
    donation.status = 'Requested';
    await donation.save();

    // Create notification for donor
    await Notification.create({
      userId: donation.donorId,
      type: 'request',
      message: `New request for your donation: ${donation.itemName}`,
      relatedId: request._id,
      relatedModel: 'Request'
    });

    // Emit socket event
    const io = req.app.get('io');
    io.to(donation.donorId.toString()).emit('new_request', {
      request,
      donation
    });

    res.status(201).json({
      success: true,
      message: 'Request sent successfully',
      request
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get All Requests for a Donation (for donor)
exports.getRequestsForDonation = async (req, res) => {
  try {
    const donation = await Donation.findOne({
      _id: req.params.donationId,
      donorId: req.userId
    });

    if (!donation) {
      return res.status(404).json({ error: 'Donation not found or unauthorized' });
    }

    const requests = await Request.find({ donationId: req.params.donationId })
      .populate('requesterId', 'name address contactNumber email')
      .sort({ date: -1 });

    res.json({
      success: true,
      count: requests.length,
      requests
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get User's Requests
exports.getMyRequests = async (req, res) => {
  try {
    const requests = await Request.find({ requesterId: req.userId })
      .populate('donationId')
      .sort({ date: -1 });

    res.json({
      success: true,
      count: requests.length,
      requests
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Accept Request
exports.acceptRequest = async (req, res) => {
  try {
    const request = await Request.findById(req.params.id)
      .populate('donationId')
      .populate('requesterId', 'name');

    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    const donation = await Donation.findById(request.donationId);

    // Check if user is the donor
    if (donation.donorId.toString() !== req.userId.toString()) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Check if already accepted
    if (request.status === 'Accepted') {
      return res.status(400).json({ error: 'Request already accepted' });
    }

    // Accept this request
    request.status = 'Accepted';
    await request.save();

    // Update donation
    donation.status = 'Donated';
    donation.acceptedRequestId = request._id;
    await donation.save();

    // Decline all other pending requests for this donation
    await Request.updateMany(
      {
        donationId: donation._id,
        _id: { $ne: request._id },
        status: 'Pending'
      },
      { status: 'Declined' }
    );

    // Create history records
    await History.create([
      {
        userId: req.userId,
        donationId: donation._id,
        otherUserId: request.requesterId,
        action: 'Donated',
        itemName: donation.itemName,
        category: donation.category
      },
      {
        userId: request.requesterId,
        donationId: donation._id,
        otherUserId: req.userId,
        action: 'Received',
        itemName: donation.itemName,
        category: donation.category
      }
    ]);

    // Create notification for requester
    await Notification.create({
      userId: request.requesterId,
      type: 'accepted',
      message: `Your request for ${donation.itemName} has been accepted!`,
      relatedId: donation._id,
      relatedModel: 'Donation'
    });

    // Emit socket events
    const io = req.app.get('io');
    io.to(request.requesterId.toString()).emit('request_accepted', {
      request,
      donation
    });

    // Get declined requests to notify
    const declinedRequests = await Request.find({
      donationId: donation._id,
      _id: { $ne: request._id },
      status: 'Declined'
    });

    for (const decReq of declinedRequests) {
      await Notification.create({
        userId: decReq.requesterId,
        type: 'declined',
        message: `Your request for ${donation.itemName} was not accepted`,
        relatedId: donation._id,
        relatedModel: 'Donation'
      });

      io.to(decReq.requesterId.toString()).emit('request_declined', {
        request: decReq,
        donation
      });
    }

    res.json({
      success: true,
      message: 'Request accepted successfully',
      request
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Decline Request
exports.declineRequest = async (req, res) => {
  try {
    const request = await Request.findById(req.params.id).populate('donationId');

    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    const donation = await Donation.findById(request.donationId);

    // Check if user is the donor
    if (donation.donorId.toString() !== req.userId.toString()) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    request.status = 'Declined';
    await request.save();

    // Check if there are any other pending requests for this donation
    const otherPendingRequests = await Request.countDocuments({
      donationId: donation._id,
      status: 'Pending'
    });

    // If no other pending requests, set donation back to Available
    if (otherPendingRequests === 0) {
      donation.status = 'Available';
      await donation.save();
    }

    // Create notification
    await Notification.create({
      userId: request.requesterId,
      type: 'declined',
      message: `Your request for ${donation.itemName} was declined`,
      relatedId: donation._id,
      relatedModel: 'Donation'
    });

    // Emit socket event
    const io = req.app.get('io');
    io.to(request.requesterId.toString()).emit('request_declined', {
      request,
      donation
    });

    res.json({
      success: true,
      message: 'Request declined',
      request
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
