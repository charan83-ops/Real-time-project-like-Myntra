const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');

// Token registration
router.post('/register', notificationController.registerToken);
router.post('/unregister', notificationController.unregisterToken);

// Preferences
router.get('/preferences', notificationController.getPreferences);
router.put('/preferences', notificationController.updatePreferences);

// Manual trigger / Test send
router.post('/send-test', notificationController.sendTestNotification);

module.exports = router;
