const mongoose = require('mongoose');

const NotificationPreferenceSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    unique: true,
    ref: 'User',
    index: true
  },
  categories: {
    order_confirmation: { type: Boolean, default: true },
    payment_success: { type: Boolean, default: true },
    payment_failure: { type: Boolean, default: true },
    shipping_updates: { type: Boolean, default: true },
    out_for_delivery: { type: Boolean, default: true },
    delivered: { type: Boolean, default: true },
    wishlist_price_drop: { type: Boolean, default: true },
    back_in_stock: { type: Boolean, default: true },
    promotional_campaigns: { type: Boolean, default: true },
    abandoned_cart: { type: Boolean, default: true }
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

NotificationPreferenceSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('NotificationPreference', NotificationPreferenceSchema);
