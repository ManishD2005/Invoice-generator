const express = require('express');
const Business = require('../models/Business');
const auth = require('../middleware/auth');

const router = express.Router();

// Get business details
router.get('/', auth, async (req, res) => {
  try {
    const business = await Business.findOne({ userId: req.user._id });
    if (!business) {
      return res.status(404).json({ message: 'Business details not found' });
    }
    res.json(business);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create or update business details
router.post('/', auth, async (req, res) => {
  try {
    const businessData = {
      ...req.body,
      userId: req.user._id
    };

    let business = await Business.findOne({ userId: req.user._id });

    if (business) {
      // Update existing business
      business = await Business.findOneAndUpdate(
        { userId: req.user._id },
        businessData,
        { new: true, runValidators: true }
      );
      res.json({ message: 'Business details updated successfully', business });
    } else {
      // Create new business
      business = new Business(businessData);
      await business.save();
      res.status(201).json({ message: 'Business details created successfully', business });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update business details
router.put('/', auth, async (req, res) => {
  try {
    const business = await Business.findOneAndUpdate(
      { userId: req.user._id },
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );

    if (!business) {
      return res.status(404).json({ message: 'Business details not found' });
    }

    res.json({ message: 'Business details updated successfully', business });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;

