import mongoose from 'mongoose';

// User Schema
const userSchema = new mongoose.Schema({
  socketId: {
    type: String,
    required: true,
    index: true
  },
  nickname: {
    type: String,
    required: true
  },
  online: {
    type: Boolean,
    default: true
  },
  status: {
    type: String,
    enum: ['available', 'busy'],
    default: 'available'
  },
  blockedUsers: {
    type: [String], // Array of blocked socketIds
    default: []
  }
}, { timestamps: true });

// Message Schema
const messageSchema = new mongoose.Schema({
  sender: {
    type: String, // socketId of sender
    required: true,
    index: true
  },
  receiver: {
    type: String, // socketId of receiver
    required: true,
    index: true
  },
  message: {
    type: String,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

// Report Schema
const reportSchema = new mongoose.Schema({
  reporter: {
    type: String, // socketId of reporter
    required: true
  },
  reporterNickname: {
    type: String,
    required: true
  },
  reportedUser: {
    type: String, // socketId of reported user
    required: true
  },
  reportedNickname: {
    type: String,
    required: true
  },
  reason: {
    type: String,
    enum: ['Spam', 'Harassment', 'Sexual content', 'Abusive language', 'Fake behavior', 'Other'],
    required: true
  },
  time: {
    type: Date,
    default: Date.now
  }
});

export const User = mongoose.model('User', userSchema);
export const Message = mongoose.model('Message', messageSchema);
export const Report = mongoose.model('Report', reportSchema);
