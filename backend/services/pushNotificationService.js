const { Expo } = require('expo-server-sdk');
const UserToken = require('../models/UserToken');
const NotificationPreference = require('../models/NotificationPreference');
const NotificationLog = require('../models/NotificationLog');

// Create a new Expo SDK client
const expo = new Expo();

// Map notification types to preference settings keys
const PREFERENCE_MAP = {
  'ORDER_CONFIRMATION': 'order_confirmation',
  'PAYMENT_SUCCESS': 'payment_success',
  'PAYMENT_FAILURE': 'payment_failure',
  'SHIPPING_UPDATES': 'shipping_updates',
  'OUT_FOR_DELIVERY': 'out_for_delivery',
  'DELIVERED': 'delivered',
  'WISHLIST_PRICE_DROP': 'wishlist_price_drop',
  'BACK_IN_STOCK': 'back_in_stock',
  'PROMOTIONAL_CAMPAIGNS': 'promotional_campaigns',
  'ABANDONED_CART': 'abandoned_cart'
};

/**
 * Sends push notification to a user's registered devices.
 * Respects user notification preference settings, checks idempotency to prevent duplicates.
 * 
 * @param {string} userId - Target User ID
 * @param {string} notificationType - Type from PREFERENCE_MAP keys
 * @param {string} title - Push title
 * @param {string} body - Push message body
 * @param {object} data - Custom payload for navigation, etc.
 * @param {string} idempotencyKey - Unique key to prevent duplicate sends
 */
async function sendPushNotification(userId, notificationType, title, body, data = {}, idempotencyKey) {
  try {
    // 1. Idempotency Check to prevent duplicate notification triggers
    const existingLog = await NotificationLog.findOne({ idempotencyKey });
    if (existingLog) {
      console.log(`Duplicate notification blocked. IdempotencyKey already exists: ${idempotencyKey}`);
      return { success: true, reason: 'duplicate', log: existingLog };
    }

    // 2. Preference Check
    const prefKey = PREFERENCE_MAP[notificationType];
    if (!prefKey) {
      throw new Error(`Invalid notification type: ${notificationType}`);
    }

    let preferences = await NotificationPreference.findOne({ userId });
    // Default to enabled if preference record doesn't exist yet
    if (preferences && preferences.categories[prefKey] === false) {
      console.log(`User ${userId} has disabled notifications for ${notificationType}`);
      return { success: false, reason: 'preference_disabled' };
    }

    // 3. Retrieve user tokens (Multiple devices support)
    const tokensList = await UserToken.find({ userId });
    if (!tokensList || tokensList.length === 0) {
      console.log(`No registered push tokens found for user ${userId}`);
      return { success: false, reason: 'no_tokens' };
    }

    const results = [];

    // Send to each token
    for (const userToken of tokensList) {
      const { token, deviceId } = userToken;

      // Validate Expo Push Token format
      if (!Expo.isExpoPushToken(token)) {
        console.error(`Push token ${token} is not a valid Expo push token. Removing...`);
        await UserToken.deleteOne({ _id: userToken._id });
        continue;
      }

      // 4. Create Notification Log entry in PENDING state
      // Use device-specific idempotency key suffix to allow multiple device dispatches but prevent duplicate runs on the same device
      const deviceIdempotencyKey = `${idempotencyKey}_${deviceId}`;
      
      let logEntry = new NotificationLog({
        userId,
        notificationType,
        deviceToken: token,
        message: `${title} - ${body}`,
        deliveryStatus: 'PENDING',
        idempotencyKey: deviceIdempotencyKey
      });

      try {
        await logEntry.save();
      } catch (err) {
        // If save fails due to duplicate key, it means we already tried sending to this specific device
        if (err.code === 11000) {
          console.log(`Blocked duplicate send for device: ${deviceId}`);
          continue;
        }
        throw err;
      }

      // Build Expo notification message payload
      const messages = [{
        to: token,
        sound: 'default',
        title,
        body,
        data: { ...data, type: notificationType },
      }];

      try {
        // 5. Send message
        const ticketChunk = await expo.sendPushNotificationsAsync(messages);
        const ticket = ticketChunk[0];

        if (ticket.status === 'ok') {
          // Success
          logEntry.deliveryStatus = 'SENT';
          await logEntry.save();
          results.push({ token, status: 'ok', ticketId: ticket.id });
        } else {
          // Failure
          const errorDetail = ticket.details?.error;
          logEntry.deliveryStatus = 'FAILED';
          logEntry.failureReason = errorDetail || ticket.message || 'Unknown send error';
          await logEntry.save();

          // Handle stale/expired tokens automatically
          if (errorDetail === 'DeviceNotRegistered') {
            console.log(`Token ${token} is expired/unregistered. Removing from DB.`);
            await UserToken.deleteOne({ token });
          }

          results.push({ token, status: 'failed', error: logEntry.failureReason });
        }
      } catch (error) {
        // Network or SDK errors
        console.error(`Error sending push notification to token ${token}:`, error);
        logEntry.deliveryStatus = 'FAILED';
        logEntry.failureReason = error.message;
        await logEntry.save();
        results.push({ token, status: 'failed', error: error.message });
      }
    }

    return { success: true, results };
  } catch (error) {
    console.error('Error in sendPushNotification service:', error);
    throw error;
  }
}

module.exports = {
  sendPushNotification,
  PREFERENCE_MAP
};
