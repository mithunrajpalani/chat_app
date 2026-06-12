import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import { User, Message, Report } from './models.js';
import { containsProfanity } from './profanity.js';

dotenv.config();

const app = express();
const httpServer = createServer(app);

// Enable dynamic CORS origin with support for Vercel deployment URL
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

const io = new Server(httpServer, {
  cors: {
    origin: FRONTEND_URL,
    methods: ['GET', 'POST', 'DELETE'],
    credentials: true
  }
});

// Middleware
app.use(cors({
  origin: FRONTEND_URL,
  methods: ['GET', 'POST', 'DELETE'],
  credentials: true
}));
app.use(express.json());

// MongoDB Connection
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/anonymous-chat';
mongoose.connect(MONGO_URI)
  .then(() => console.log('MongoDB connected successfully.'))
  .catch(err => console.error('MongoDB connection error:', err));

// REST API Routes

// Submit a report
app.post('/api/reports', async (req, res) => {
  try {
    const { reporter, reporterNickname, reportedUser, reportedNickname, reason } = req.body;
    
    if (!reporter || !reporterNickname || !reportedUser || !reportedNickname || !reason) {
      return res.status(400).json({ error: 'All report fields are required.' });
    }

    const report = new Report({
      reporter,
      reporterNickname,
      reportedUser,
      reportedNickname,
      reason,
      time: new Date()
    });

    await report.save();
    res.status(201).json({ message: 'Report submitted successfully.', report });
  } catch (error) {
    console.error('Error submitting report:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// Get all reports (Admin Dashboard)
app.get('/api/reports', async (req, res) => {
  try {
    const reports = await Report.find().sort({ time: -1 });
    res.json(reports);
  } catch (error) {
    console.error('Error fetching reports:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// Delete a report (Admin Dashboard resolution)
app.delete('/api/reports/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await Report.findByIdAndDelete(id);
    res.json({ message: 'Report resolved/deleted successfully.' });
  } catch (error) {
    console.error('Error deleting report:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// Helper: Broadcast updated online users list to everyone
async function broadcastUserList() {
  try {
    const users = await User.find({ online: true });
    io.emit('update_user_list', users);
  } catch (err) {
    console.error('Error broadcasting user list:', err);
  }
}

// Socket.IO Connection Handler
io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  // Register user nickname and status
  socket.on('register', async ({ nickname, status, blockedUsers }) => {
    try {
      await User.findOneAndUpdate(
        { socketId: socket.id },
        { 
          nickname, 
          status: status || 'available', 
          online: true, 
          blockedUsers: blockedUsers || [] 
        },
        { upsert: true, returnDocument: 'after' }
      );
      
      console.log(`User registered: ${nickname} (${socket.id})`);
      await broadcastUserList();
    } catch (err) {
      console.error('Registration error:', err);
    }
  });

  // Toggle availability status
  socket.on('update_status', async ({ status }) => {
    try {
      await User.findOneAndUpdate({ socketId: socket.id }, { status });
      await broadcastUserList();
    } catch (err) {
      console.error('Update status error:', err);
    }
  });

  // Sync blocked users from client
  socket.on('sync_blocked_users', async ({ blockedUsers }) => {
    try {
      await User.findOneAndUpdate({ socketId: socket.id }, { blockedUsers: blockedUsers || [] });
    } catch (err) {
      console.error('Sync blocked users error:', err);
    }
  });

  // Handle private messaging
  socket.on('private_message', async ({ receiverSocketId, message }) => {
    try {
      // 1. Bad-word filter
      if (containsProfanity(message)) {
        socket.emit('message_blocked', { 
          receiverSocketId,
          message: "Message blocked. Please be respectful." 
        });
        return;
      }

      const senderUser = await User.findOne({ socketId: socket.id });
      const receiverUser = await User.findOne({ socketId: receiverSocketId });

      if (!receiverUser) {
        socket.emit('message_error', { 
          receiverSocketId,
          message: "User is no longer online." 
        });
        return;
      }

      // 2. Block validation
      if (
        senderUser.blockedUsers.includes(receiverSocketId) || 
        receiverUser.blockedUsers.includes(socket.id)
      ) {
        socket.emit('message_error', { 
          receiverSocketId,
          message: "Cannot send message. Block list active." 
        });
        return;
      }

      // 3. Save message
      const msg = new Message({
        sender: socket.id,
        receiver: receiverSocketId,
        message,
        timestamp: new Date()
      });
      await msg.save();

      // 4. Deliver message
      io.to(receiverSocketId).emit('private_message', {
        _id: msg._id,
        sender: socket.id,
        senderNickname: senderUser.nickname,
        message,
        timestamp: msg.timestamp
      });

      // Confirm to sender
      socket.emit('private_message_sent', {
        _id: msg._id,
        receiver: receiverSocketId,
        message,
        timestamp: msg.timestamp
      });

    } catch (err) {
      console.error('Private message error:', err);
      socket.emit('message_error', { message: "Failed to deliver message." });
    }
  });

  // Typing status indicator
  socket.on('typing', ({ receiverSocketId, isTyping }) => {
    io.to(receiverSocketId).emit('user_typing', {
      senderSocketId: socket.id,
      isTyping
    });
  });

  // Message read/seen status update
  socket.on('message_seen', ({ senderSocketId, messageId }) => {
    io.to(senderSocketId).emit('message_status_update', {
      messageId,
      status: 'seen'
    });
  });

  // Disconnect active chat session
  socket.on('disconnect_chat', ({ receiverSocketId }) => {
    io.to(receiverSocketId).emit('chat_disconnected', {
      senderSocketId: socket.id
    });
  });

  // Socket Disconnect
  socket.on('disconnect', async () => {
    console.log(`Socket disconnected: ${socket.id}`);
    try {
      // Find the user to get their nickname before deleting
      const user = await User.findOne({ socketId: socket.id });
      if (user) {
        // Broadcast disconnect event to any other users who might be in a chat with this user
        socket.broadcast.emit('chat_disconnected', { senderSocketId: socket.id });
        
        // Remove from online list
        await User.deleteOne({ socketId: socket.id });
        console.log(`User removed: ${user.nickname}`);
      }
      await broadcastUserList();
    } catch (err) {
      console.error('Disconnect cleanup error:', err);
    }
  });
});

const PORT = process.env.PORT || 5001;
httpServer.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
