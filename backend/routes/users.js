const express = require('express');
const User = require('../models/User');
const authenticateToken = require('../middleware/auth');

const router = express.Router();

// Get all users (for search)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { search } = req.query;
    const query = search 
      ? { 
          name: { $regex: search, $options: 'i' }, 
          _id: { $ne: req.user.userId } 
        }
      : { _id: { $ne: req.user.userId } };

    const users = await User.find(query)
      .select('name email avatar online lastSeen')
      .limit(20);

    res.json({ users });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get current user
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ user });
  } catch (error) {
    console.error('Get current user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
