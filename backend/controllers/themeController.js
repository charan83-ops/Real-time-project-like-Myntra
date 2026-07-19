const ThemePreference = require('../models/ThemePreference');
const mongoose = require('mongoose');

// Helper to extract or generate user ID (consistent with notificationController)
const getUserId = (req) => {
  if (req.user && req.user.id) return req.user.id;
  if (req.body.userId && mongoose.Types.ObjectId.isValid(req.body.userId)) {
    return req.body.userId;
  }
  if (req.headers['x-user-id'] && mongoose.Types.ObjectId.isValid(req.headers['x-user-id'])) {
    return req.headers['x-user-id'];
  }
  return new mongoose.Types.ObjectId("64b8fb492fd3714dfb074a3f");
};

/**
 * Retrieve active theme settings for the logged-in user
 */
exports.getThemePreference = async (req, res, next) => {
  try {
    const userId = getUserId(req);

    let preference = await ThemePreference.findOne({ userId });
    
    // Create defaults if not found
    if (!preference) {
      preference = await ThemePreference.create({ userId, themeMode: 'system' });
    }

    res.status(200).json({
      success: true,
      data: {
        themeMode: preference.themeMode
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Sync / update user's theme selection
 */
exports.updateThemePreference = async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const { themeMode } = req.body;

    if (!themeMode || !['light', 'dark', 'system'].includes(themeMode)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid themeMode. Must be one of: light, dark, system.'
      });
    }

    const preference = await ThemePreference.findOneAndUpdate(
      { userId },
      { themeMode, updatedAt: new Date() },
      { upsert: true, new: true }
    );

    res.status(200).json({
      success: true,
      message: 'Theme preferences synchronized successfully.',
      data: {
        themeMode: preference.themeMode
      }
    });
  } catch (error) {
    next(error);
  }
};
