const mongoose = require('mongoose');

const UserTokenSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'User',
    index: true
  },
  token: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  deviceId: {
    type: String,
    required: true,
    trim: true
  },
  deviceType: {
    type: String,
    enum: ['ios', 'android', 'web'],
    default: 'android'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Compound index to ensure clean query path when checking user tokens
UserTokenSchema.index({ userId: 1, deviceId: 1 });

module.exports = mongoose.model('UserToken', UserTokenSchema);
