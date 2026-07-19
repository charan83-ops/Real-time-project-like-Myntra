const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');

// Seeding and history lists
router.get('/seed', orderController.seedOrders);
router.get('/', orderController.getOrders);
router.get('/:id', orderController.getOrderDetails);

// Document downloads
router.get('/:id/invoice', orderController.downloadInvoice);

// Order action states
router.post('/:id/cancel', orderController.cancelOrder);
router.post('/:id/return', orderController.returnOrder);
router.post('/:id/reorder', orderController.reorderItems);

// Gateway Webhooks (Secure endpoint)
router.post('/webhook/payment', orderController.verifyPaymentWebhook);

module.exports = router;
