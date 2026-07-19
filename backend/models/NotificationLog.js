const mongoose = require('mongoose');

const NotificationLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'User',
    index: true
  },
  notificationType: {
    type: String,
    required: true,
    enum: [
      'ORDER_CONFIRMATION',
      'PAYMENT_SUCCESS',
      'PAYMENT_FAILURE',
      'SHIPPING_UPDATES',
      'OUT_FOR_DELIVERY',
      'DELIVERED',
      'WISHLIST_PRICE_DROP',
      'BACK_IN_STOCK',
      'PROMOTIONAL_CAMPAIGNS',
      'ABANDONED_CART'
    ]
  },
  deviceToken: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true
  },
  sentTime: {
    type: Date,
    default: Date.now,
    index: true
  },
  deliveryStatus: {
    type: String,
    enum: ['PENDING', 'SENT', 'FAILED'],
    default: 'PENDING',
    index: true
  },
  failureReason: {
    type: String
  },
  idempotencyKey: {
    type: String,
    required: true,
    unique: true,
    trim: true
  }
});

// Compound index to help search logs for a user by status or type
NotificationLogSchema.index({ userId: 1, notificationType: 1 });

module.exports = mongoose.model('NotificationLog', NotificationLogSchema);
