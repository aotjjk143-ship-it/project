const Chat = require('../models/Chat');
const Donation = require('../models/Donation');
const Request = require('../models/Request');
const Notification = require('../models/Notification');

// Get Chat Messages
exports.getChatMessages = async (req, res) => {
  try {
    const { donationId } = req.params;

    const donation = await Donation.findById(donationId);
    if (!donation) {
      return res.status(404).json({ error: 'Donation not found' });
    }

    // Check if user is involved in this donation
    const isDonor = donation.donorId.toString() === req.userId.toString();
    
    let receiverId;
    if (isDonor && donation.acceptedRequestId) {
      const request = await Request.findById(donation.acceptedRequestId);
      receiverId = request.requesterId;
    } else {
      const request = await Request.findOne({
        donationId,
        requesterId: req.userId,
        status: 'Accepted'
      });
      if (request) {
        receiverId = donation.donorId;
      }
    }

    if (!isDonor && donation.donorId.toString() !== req.userId.toString() && !receiverId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const messages = await Chat.find({ donationId })
      .populate('senderId', 'name')
      .sort({ timestamp: 1 });

    // Mark messages as read
    await Chat.updateMany(
      {
        donationId,
        senderId: { $ne: req.userId },
        isRead: false
      },
      { isRead: true }
    );

    res.json({
      success: true,
      messages
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Send Chat Message
exports.sendMessage = async (req, res) => {
  try {
    const { donationId, message } = req.body;

    const donation = await Donation.findById(donationId);
    if (!donation) {
      return res.status(404).json({ error: 'Donation not found' });
    }

    // Determine donor and receiver
    const isDonor = donation.donorId.toString() === req.userId.toString();
    let receiverId;

    if (isDonor) {
      const request = await Request.findById(donation.acceptedRequestId);
      if (!request) {
        return res.status(400).json({ error: 'No accepted request found' });
      }
      receiverId = request.requesterId;
    } else {
      const request = await Request.findOne({
        donationId,
        requesterId: req.userId,
        status: 'Accepted'
      });
      if (!request) {
        return res.status(403).json({ error: 'Unauthorized' });
      }
      receiverId = donation.donorId;
    }

    const chatMessage = await Chat.create({
      donorId: donation.donorId,
      receiverId,
      donationId,
      senderId: req.userId,
      message
    });

    await chatMessage.populate('senderId', 'name');

    // Create notification
    await Notification.create({
      userId: receiverId,
      type: 'chat',
      message: `New message about ${donation.itemName}`,
      relatedId: donationId,
      relatedModel: 'Donation'
    });

    // Emit socket event
    const io = req.app.get('io');
    io.to(receiverId.toString()).emit('new_message', {
      message: chatMessage,
      donationId
    });

    res.status(201).json({
      success: true,
      message: chatMessage
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get Active Chats
exports.getActiveChats = async (req, res) => {
  try {
    // Find donations where user is donor and status is Donated
    const donatedItems = await Donation.find({
      donorId: req.userId,
      status: 'Donated'
    }).populate('acceptedRequestId');

    // Find donations where user is receiver
    const receivedRequests = await Request.find({
      requesterId: req.userId,
      status: 'Accepted'
    }).populate('donationId');

    const chats = [];

    // Add donated items chats
    for (const donation of donatedItems) {
      if (donation.acceptedRequestId) {
        const lastMessage = await Chat.findOne({ donationId: donation._id })
          .sort({ timestamp: -1 })
          .populate('senderId', 'name');

        const otherUser = await Request.findById(donation.acceptedRequestId)
          .populate('requesterId', 'name');

        chats.push({
          donationId: donation._id,
          itemName: donation.itemName,
          otherUser: otherUser.requesterId,
          lastMessage,
          role: 'donor'
        });
      }
    }

    // Add received items chats
    for (const request of receivedRequests) {
      const lastMessage = await Chat.findOne({ donationId: request.donationId._id })
        .sort({ timestamp: -1 })
        .populate('senderId', 'name');

      const donor = await Donation.findById(request.donationId._id)
        .populate('donorId', 'name');

      chats.push({
        donationId: request.donationId._id,
        itemName: request.donationId.itemName,
        otherUser: donor.donorId,
        lastMessage,
        role: 'receiver'
      });
    }

    res.json({
      success: true,
      chats
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Clear Chat Messages (Delete all messages for a donation)
exports.clearChat = async (req, res) => {
  try {
    const { donationId } = req.params;

    const donation = await Donation.findById(donationId);
    if (!donation) {
      return res.status(404).json({ error: 'Donation not found' });
    }

    // Check if user is involved in this donation
    const isDonor = donation.donorId.toString() === req.userId.toString();
    
    let isReceiver = false;
    if (donation.acceptedRequestId) {
      const request = await Request.findById(donation.acceptedRequestId);
      isReceiver = request.requesterId.toString() === req.userId.toString();
    }

    if (!isDonor && !isReceiver) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Delete all messages for this donation
    await Chat.deleteMany({ donationId });

    res.json({
      success: true,
      message: 'Chat cleared successfully'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
