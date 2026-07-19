const mongoose = require('mongoose');

const ThemePreferenceSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    unique: true,
    ref: 'User',
    index: true
  },
  themeMode: {
    type: String,
    enum: ['light', 'dark', 'system'],
    default: 'system'
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

ThemePreferenceSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('ThemePreference', ThemePreferenceSchema);
