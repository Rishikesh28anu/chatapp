const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');
const Conversation = require('../models/Conversation');

// Store connected users
const connectedUsers = new Map();

module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log('🔌 New client connected:', socket.id);

    // Authenticate socket connection
    socket.on('authenticate', async (token) => {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
        socket.userId = decoded.userId;
        connectedUsers.set(decoded.userId, socket.id);

        // Update user online status
        await User.findByIdAndUpdate(decoded.userId, {
          online: true,
          socketId: socket.id
        });

        // Broadcast online status to all users
        io.emit('user_status', { userId: decoded.userId, online: true });

        console.log(`User ${decoded.userId} authenticated`);
        socket.emit('authenticated', { success: true });
      } catch (error) {
        console.error('Socket authentication error:', error);
        socket.emit('auth_error', { error: 'Authentication failed' });
      }
    });

    // Join conversation room
    socket.on('join_conversation', (conversationId) => {
      socket.join(conversationId);
      console.log(`👥 User joined conversation: ${conversationId}`);
    });

    // Leave conversation room
    socket.on('leave_conversation', (conversationId) => {
      socket.leave(conversationId);
      console.log(`User left conversation: ${conversationId}`);
    });

    // Send message
    socket.on('send_message', async (data) => {
      try {
        const { conversationId, text, type = 'text' } = data;

        if (!socket.userId) {
          socket.emit('message_error', { error: 'Not authenticated' });
          return;
        }

        const message = new Message({
          conversationId,
          sender: socket.userId,
          text,
          type,
          status: 'sent'
        });

        await message.save();
        await message.populate('sender', 'name avatar');

        // Update conversation
        await Conversation.findByIdAndUpdate(conversationId, {
          lastMessage: message._id,
          lastMessageTime: message.createdAt
        });

        // Emit to conversation room
        io.to(conversationId).emit('new_message', message);

        // Update message status to delivered
        setTimeout(async () => {
          message.status = 'delivered';
          await message.save();
          io.to(conversationId).emit('message_status', {
            messageId: message._id,
            status: 'delivered'
          });
        }, 100);

      } catch (error) {
        console.error('Send message error:', error);
        socket.emit('message_error', { error: 'Failed to send message' });
      }
    });

    // Typing indicator
    socket.on('typing', (data) => {
      const { conversationId, isTyping } = data;
      socket.to(conversationId).emit('user_typing', {
        userId: socket.userId,
        isTyping
      });
    });

    // Message seen
    socket.on('message_seen', async (data) => {
      try {
        const { messageId, conversationId } = data;
        
        const message = await Message.findById(messageId);
        if (message && !message.readBy.includes(socket.userId)) {
          message.readBy.push(socket.userId);
          message.status = 'seen';
          await message.save();

          io.to(conversationId).emit('message_status', {
            messageId: message._id,
            status: 'seen'
          });
        }
      } catch (error) {
        console.error('Message seen error:', error);
      }
    });

    // Disconnect
    socket.on('disconnect', async () => {
      if (socket.userId) {
        connectedUsers.delete(socket.userId);
        
        // Update user offline status
        await User.findByIdAndUpdate(socket.userId, {
          online: false,
          lastSeen: new Date(),
          socketId: ''
        });

        // Broadcast offline status
        io.emit('user_status', { userId: socket.userId, online: false });
        
        console.log(`User ${socket.userId} disconnected`);
      }
    });
  });
};