const express = require('express');
const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const authenticateToken = require('../middleware/auth');

const router = express.Router();

// Send message (REST backup for WebSocket)
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { conversationId, text, type = 'text' } = req.body;

    if (!text || !conversationId) {
      return res.status(400).json({ error: 'Message text and conversation ID required' });
    }

    // Verify user is part of conversation
    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.user.userId
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    const message = new Message({
      conversationId,
      sender: req.user.userId,
      text,
      type,
      status: 'sent'
    });

    await message.save();
    await message.populate('sender', 'name avatar');

    // Update conversation's last message
    conversation.lastMessage = message._id;
    conversation.lastMessageTime = message.createdAt;
    await conversation.save();

    res.status(201).json({ message });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Mark message as seen
router.put('/:messageId/seen', authenticateToken, async (req, res) => {
  try {
    const message = await Message.findById(req.params.messageId);
    
    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    if (!message.readBy.includes(req.user.userId)) {
      message.readBy.push(req.user.userId);
      message.status = 'seen';
      await message.save();
    }

    res.json({ message });
  } catch (error) {
    console.error('Mark seen error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
