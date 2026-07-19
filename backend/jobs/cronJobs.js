const cron = require('node-cron');
const mongoose = require('mongoose');
const { sendPushNotification } = require('../services/pushNotificationService');
const UserToken = require('../models/UserToken');
const NotificationLog = require('../models/NotificationLog');

// To demonstrate the cron job, we will create a mock Cart database schema checking pattern
// In a real application, you would import your Cart model here.
// const Cart = require('../models/Cart');

/**
 * Checks for users with abandoned carts and sends push notification reminders.
 * Runs every hour in production, but configurable.
 */
async function checkAbandonedCarts() {
  console.log('Running scheduled check for abandoned carts...');

  try {
    // Current date thresholds
    const now = new Date();
    // Consider cart "abandoned" if updated more than 2 hours ago
    const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
    // Limit reminders to once every 24 hours to prevent user fatigue
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    // MOCK CART RETRIEVAL OR GENERIC USER ITERATOR
    // In production:
    // const abandonedCarts = await Cart.find({
    //   items: { $not: { $size: 0 } },
    //   updatedAt: { $lte: twoHoursAgo }
    // });
    
    // For demonstration and evaluation, let's find users who have registered push tokens
    // and have NOT received an abandoned cart reminder in the last 24 hours.
    // This allows us to demo the notification system easily.
    const activeUsers = await UserToken.distinct('userId');

    for (const userId of activeUsers) {
      // Check if user received abandoned cart notification in the last 24 hours
      const recentNotification = await NotificationLog.findOne({
        userId,
        notificationType: 'ABANDONED_CART',
        sentTime: { $gte: twentyFourHoursAgo },
        deliveryStatus: 'SENT'
      });

      if (recentNotification) {
        console.log(`User ${userId} already received an abandoned cart notification in the last 24 hours. Skipping.`);
        continue;
      }

      // Generate a unique idempotency key based on userId and the current date (down to the day or hour)
      // This ensures that even if the cron runs multiple times, only one notification goes out
      const dateString = now.toISOString().split('T')[0]; // YYYY-MM-DD
      const idempotencyKey = `abandoned_cart_${userId}_${dateString}`;

      // In a real database, we would check if they have items in their cart:
      // const cart = await Cart.findOne({ userId, items: { $not: { $size: 0 } } });
      // if (!cart) continue;

      console.log(`Triggering abandoned cart reminder push notification for user: ${userId}`);
      
      await sendPushNotification(
        userId,
        'ABANDONED_CART',
        '🛒 Items are waiting in your cart!',
        'Get them before they sell out! Use code MYNTRA10 for 10% off.',
        { screen: 'CartScreen' },
        idempotencyKey
      );
    }
  } catch (error) {
    console.error('Error executing checkAbandonedCarts cron job:', error);
  }
}

/**
 * Initializes all backend cron jobs
 */
function startCronJobs() {
  // Run cart check every hour: '0 * * * *'
  // For demonstration / testing: run every 30 minutes: '*/30 * * * *'
  cron.schedule('0 * * * *', () => {
    checkAbandonedCarts();
  });
  
  console.log('Scheduled push notification cron jobs started.');
}

module.exports = {
  startCronJobs,
  checkAbandonedCarts // exported for manual triggers during testing
};
