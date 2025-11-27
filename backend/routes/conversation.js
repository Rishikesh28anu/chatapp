const express = require('express');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const authenticateToken = require('../middleware/auth');

const router = express.Router();

// Get all conversations for current user
router.get('/', authenticateToken, async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user.userId
    })
      .populate('participants', 'name email avatar online lastSeen')
      .populate('lastMessage')
      .sort({ lastMessageTime: -1 });

    res.json({ conversations });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create or get conversation
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { participantId, isGroup, groupName, participantIds } = req.body;

    let conversation;

    if (isGroup) {
      // Create group conversation
      if (!participantIds || participantIds.length === 0) {
        return res.status(400).json({ error: 'Group must have participants' });
      }

      conversation = new Conversation({
        participants: [req.user.userId, ...participantIds],
        isGroup: true,
        groupName: groupName || 'New Group',
        groupAdmin: req.user.userId
      });
      await conversation.save();
    } else {
      // Check if 1-on-1 conversation already exists
      if (!participantId) {
        return res.status(400).json({ error: 'Participant ID required' });
      }

      conversation = await Conversation.findOne({
        isGroup: false,
        participants: { $all: [req.user.userId, participantId] }
      });

      if (!conversation) {
        // Create new conversation
        conversation = new Conversation({
          participants: [req.user.userId, participantId],
          isGroup: false
        });
        await conversation.save();
      }
    }

    await conversation.populate('participants', 'name email avatar online lastSeen');
    res.status(201).json({ conversation });
  } catch (error) {
    console.error('Create conversation error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get messages for a conversation
router.get('/:conversationId/messages', authenticateToken, async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    // Verify user is part of conversation
    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.user.userId
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    const messages = await Message.find({ conversationId })
      .populate('sender', 'name avatar')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Message.countDocuments({ conversationId });

    res.json({
      messages: messages.reverse(),
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      totalMessages: count
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;