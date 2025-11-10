const History = require('../models/History');

// Get User History
exports.getHistory = async (req, res) => {
  try {
    const history = await History.find({ userId: req.userId })
      .populate('otherUserId', 'name address contactNumber')
      .populate('donationId', 'imageURL')
      .sort({ date: -1 });

    res.json({
      success: true,
      history
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get Donation Statistics
exports.getStats = async (req, res) => {
  try {
    const donated = await History.countDocuments({
      userId: req.userId,
      action: 'Donated'
    });

    const received = await History.countDocuments({
      userId: req.userId,
      action: 'Received'
    });

    res.json({
      success: true,
      stats: {
        donated,
        received,
        total: donated + received
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
