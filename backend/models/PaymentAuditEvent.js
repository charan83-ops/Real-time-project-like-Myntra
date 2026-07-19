const mongoose = require('mongoose');

const PaymentAuditEventSchema = new mongoose.Schema({
  eventId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    index: true
  },
  provider: {
    type: String,
    enum: ['stripe', 'razorpay', 'paypal', 'mock'],
    required: true
  },
  eventType: {
    type: String,
    required: true
  },
  payload: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  receivedAt: {
    type: Date,
    default: Date.now,
    index: true
  }
});

module.exports = mongoose.model('PaymentAuditEvent', PaymentAuditEventSchema);
