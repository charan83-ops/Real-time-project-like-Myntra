const UserToken = require('../models/UserToken');
const NotificationPreference = require('../models/NotificationPreference');
const { sendPushNotification } = require('../services/pushNotificationService');
const mongoose = require('mongoose');

// Helper to extract or generate user ID (for demo/auth fallback)
const getUserId = (req) => {
  // If standard auth middleware sets req.user.id, use it. Otherwise fallback to body or header.
  if (req.user && req.user.id) return req.user.id;
  if (req.body.userId && mongoose.Types.ObjectId.isValid(req.body.userId)) {
    return req.body.userId;
  }
  if (req.headers['x-user-id'] && mongoose.Types.ObjectId.isValid(req.headers['x-user-id'])) {
    return req.headers['x-user-id'];
  }
  // For sandbox testing, let's auto-generate a static ObjectId if none provided
  return new mongoose.Types.ObjectId("64b8fb492fd3714dfb074a3f");
};

/**
 * Register a device token for push notifications
 */
exports.registerToken = async (req, res, next) => {
  try {
    const { token, deviceId, deviceType } = req.body;
    const userId = getUserId(req);

    if (!token || !deviceId) {
      return res.status(400).json({
        success: false,
        message: 'Token and deviceId are required fields.'
      });
    }

    // Upsert token to support multiple devices and avoid duplicate rows
    const userToken = await UserToken.findOneAndUpdate(
      { token },
      { userId, deviceId, deviceType: deviceType || 'android', createdAt: new Date() },
      { upsert: true, new: true }
    );

    // Also initialize default notification preferences if not already present
    await NotificationPreference.findOneAndUpdate(
      { userId },
      { $setOnInsert: { userId } },
      { upsert: true }
    );

    res.status(200).json({
      success: true,
      message: 'Push token registered successfully.',
      data: userToken
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Unregister a device token (e.g. on user logout)
 */
exports.unregisterToken = async (req, res, next) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Token is required to unregister device.'
      });
    }

    await UserToken.deleteOne({ token });

    res.status(200).json({
      success: true,
      message: 'Push token unregistered successfully.'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get notification preferences for the user
 */
exports.getPreferences = async (req, res, next) => {
  try {
    const userId = getUserId(req);

    let preferences = await NotificationPreference.findOne({ userId });
    
    // Create defaults if not found
    if (!preferences) {
      preferences = await NotificationPreference.create({ userId });
    }

    res.status(200).json({
      success: true,
      data: preferences.categories
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update notification preferences
 */
exports.updatePreferences = async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const { preferences } = req.body; // Expects object e.g. { order_confirmation: false }

    if (!preferences) {
      return res.status(400).json({
        success: false,
        message: 'Preferences object is required.'
      });
    }

    // Find and update categories mapping
    const prefRecord = await NotificationPreference.findOne({ userId });
    if (!prefRecord) {
      // Create if it doesn't exist
      await NotificationPreference.create({
        userId,
        categories: { ...preferences }
      });
    } else {
      // Update existing keys
      Object.keys(preferences).forEach((key) => {
        prefRecord.categories[key] = preferences[key];
      });
      await prefRecord.save();
    }

    const updated = await NotificationPreference.findOne({ userId });

    res.status(200).json({
      success: true,
      message: 'Preferences updated successfully.',
      data: updated.categories
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Manually trigger a notification (useful for testing & admin-led promotional campaigns)
 */
exports.sendTestNotification = async (req, res, next) => {
  try {
    const { userId, type, title, body, data, idempotencyKey } = req.body;

    if (!userId || !type || !title || !body) {
      return res.status(400).json({
        success: false,
        message: 'userId, type, title, and body are required to send notifications.'
      });
    }

    // Generate random idempotency key if not supplied to prevent endpoint errors
    const actualIdempotencyKey = idempotencyKey || `test_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const result = await sendPushNotification(
      userId,
      type,
      title,
      body,
      data || {},
      actualIdempotencyKey
    );

    res.status(200).json({
      success: true,
      message: 'Notification trigger process executed.',
      result
    });
  } catch (error) {
    next(error);
  }
};
