const Order = require('../models/Order');
const PaymentAuditEvent = require('../models/PaymentAuditEvent');
const { sendPushNotification } = require('../services/pushNotificationService');
const mongoose = require('mongoose');
const PDFDocument = require('pdfkit');
const crypto = require('crypto');

// Helper to extract or generate user ID (consistent across backend)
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
 * Get user's order history with server-side pagination, filtering, and sorting
 */
exports.getOrders = async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const {
      page = 1,
      limit = 10,
      status,
      paymentMethod,
      startDate,
      endDate,
      sortBy = 'newest'
    } = req.query;

    const query = { userId };

    // 1. Filtering logic
    if (status) {
      query.status = status;
    }
    if (paymentMethod) {
      query.paymentMethod = paymentMethod;
    }
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        query.createdAt.$lte = new Date(endDate);
      }
    }

    // 2. Sorting logic
    let sortOption = {};
    if (sortBy === 'newest') {
      sortOption = { createdAt: -1 };
    } else if (sortBy === 'oldest') {
      sortOption = { createdAt: 1 };
    } else if (sortBy === 'highest_amount') {
      sortOption = { totalAmount: -1 };
    } else if (sortBy === 'lowest_amount') {
      sortOption = { totalAmount: 1 };
    }

    // 3. Paginated search
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const orders = await Order.find(query)
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum);

    const total = await Order.countDocuments(query);
    const pages = Math.ceil(total / limitNum);

    res.status(200).json({
      success: true,
      data: orders,
      pagination: {
        page: pageNum,
        limit: limitNum,
        pages,
        total
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get individual order details by ID
 */
exports.getOrderDetails = async (req, res, next) => {
  try {
    const { id } = req.params;
    const order = await Order.findById(id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.'
      });
    }

    res.status(200).json({
      success: true,
      data: order
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Request cancellation of an order
 * Condition: Only allowed if status is PENDING or PROCESSING.
 */
exports.cancelOrder = async (req, res, next) => {
  try {
    const { id } = req.params;
    const order = await Order.findById(id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.'
      });
    }

    // Action validation based on status
    if (!['PENDING', 'PROCESSING'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: `Order cannot be cancelled. Active state is ${order.status}.`
      });
    }

    // Transition state
    order.status = 'CANCELLED';
    order.paymentStatus = 'REFUNDED'; // refund mock
    
    order.deliveryTimeline.push({
      status: 'CANCELLED',
      title: 'Order Cancelled',
      description: 'The order cancellation request was completed successfully.',
      timestamp: new Date()
    });

    await order.save();

    // Trigger Notification
    try {
      await sendPushNotification(
        order.userId,
        'ORDER_CONFIRMATION', // fallback category
        '❌ Order Cancelled',
        `Your order #${order.invoiceNumber} has been successfully cancelled.`,
        { screen: 'OrderDetail', orderId: order._id.toString() },
        `cancel_notif_${order._id}_${Date.now()}`
      );
    } catch (e) {
      console.error('Failed to dispatch cancellation notification:', e);
    }

    res.status(200).json({
      success: true,
      message: 'Order cancelled successfully.',
      data: order
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Request return of a delivered product order
 * Condition: Only allowed if status is DELIVERED and within 14 days of creation.
 */
exports.returnOrder = async (req, res, next) => {
  try {
    const { id } = req.params;
    const order = await Order.findById(id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.'
      });
    }

    // Action validation based on status
    if (order.status !== 'DELIVERED') {
      return res.status(400).json({
        success: false,
        message: 'Only delivered orders can be requested for returns.'
      });
    }

    // Check return period timeline (14 days limit)
    const fourteenDays = 14 * 24 * 60 * 60 * 1000;
    const isWithinReturnWindow = (new Date() - new Date(order.createdAt)) <= fourteenDays;

    if (!isWithinReturnWindow) {
      return res.status(400).json({
        success: false,
        message: 'Return window expired. Returns must be requested within 14 days of delivery.'
      });
    }

    // Transition state
    order.status = 'RETURN_REQUESTED';
    order.deliveryTimeline.push({
      status: 'RETURN_REQUESTED',
      title: 'Return Requested',
      description: 'Your product return request has been submitted for verification.',
      timestamp: new Date()
    });

    await order.save();

    // Trigger notification
    try {
      await sendPushNotification(
        order.userId,
        'SHIPPING_UPDATES',
        '🔄 Return Requested',
        `Return request for order #${order.invoiceNumber} is under review.`,
        { screen: 'OrderDetail', orderId: order._id.toString() },
        `return_notif_${order._id}_${Date.now()}`
      );
    } catch (e) {
      console.error('Failed to dispatch return notification:', e);
    }

    res.status(200).json({
      success: true,
      message: 'Return request submitted successfully.',
      data: order
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Reorder previously purchased items with one click
 */
exports.reorderItems = async (req, res, next) => {
  try {
    const { id } = req.params; // past order id
    const userId = getUserId(req);
    const pastOrder = await Order.findById(id);

    if (!pastOrder) {
      return res.status(404).json({
        success: false,
        message: 'Past order record not found.'
      });
    }

    // Create a new order with duplicate items
    const newInvoiceNumber = `INV-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const newTransactionId = `txn_${Math.random().toString(36).substr(2, 9)}`;

    const newOrder = new Order({
      userId,
      invoiceNumber: newInvoiceNumber,
      items: pastOrder.items.map(item => ({
        productId: item.productId,
        name: item.name,
        brand: item.brand,
        price: item.price,
        quantity: item.quantity,
        imageUrl: item.imageUrl
      })),
      totalAmount: pastOrder.totalAmount,
      status: 'PENDING',
      paymentMethod: pastOrder.paymentMethod,
      paymentStatus: 'PENDING',
      transactionId: newTransactionId,
      deliveryTimeline: [{
        status: 'PENDING',
        title: 'Order Placed',
        description: 'Your reorder request was successfully registered.',
        timestamp: new Date()
      }]
    });

    await newOrder.save();

    res.status(201).json({
      success: true,
      message: 'Reorder placed successfully.',
      data: newOrder
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Generate a PDF invoice dynamically using PDFKit
 */
exports.downloadInvoice = async (req, res, next) => {
  try {
    const { id } = req.params;
    const order = await Order.findById(id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.'
      });
    }

    // Initialize PDF Document
    const doc = new PDFDocument({ margin: 50 });
    
    // Set headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=Invoice_${order.invoiceNumber}.pdf`);
    
    doc.pipe(res);

    // Styling Colors matching premium Myntra branding pink (#FF3E6C)
    const primaryColor = '#FF3E6C';
    const darkTextColor = '#282C3F';
    const lightTextColor = '#7E808C';

    // Header Title
    doc.fillColor(primaryColor)
       .fontSize(22)
       .text('MYNTRA CLONE', 50, 45)
       .fontSize(10)
       .fillColor(lightTextColor)
       .text('Premium E-Commerce Platform', 50, 70);

    // Invoice Meta info
    doc.fillColor(darkTextColor)
       .fontSize(12)
       .text(`INVOICE: ${order.invoiceNumber}`, 400, 45)
       .fontSize(10)
       .fillColor(lightTextColor)
       .text(`Date: ${new Date(order.createdAt).toLocaleDateString()}`, 400, 60)
       .text(`Payment: ${order.paymentMethod}`, 400, 75);

    doc.moveDown(2);
    
    // Draw horizontal line
    doc.strokeColor('#EAEAEC').lineWidth(1).moveTo(50, 100).lineTo(550, 100).stroke();

    // Bill To details
    doc.fillColor(darkTextColor).fontSize(12).text('BILL TO:', 50, 120);
    doc.fillColor(lightTextColor).fontSize(10).text(`User ID: ${order.userId}`, 50, 135);
    doc.text('Shipping Address: 123 E-Commerce Tech Lane, Tech Park, India', 50, 150);

    doc.moveDown(2);

    // Items table header
    let y = 200;
    doc.fillColor(primaryColor).fontSize(10).text('Brand & Product', 50, y);
    doc.text('Qty', 350, y);
    doc.text('Price', 400, y);
    doc.text('Amount', 480, y);
    
    doc.strokeColor('#EAEAEC').moveTo(50, y + 15).lineTo(550, y + 15).stroke();

    // Table rows
    y = 230;
    doc.fillColor(darkTextColor);
    order.items.forEach(item => {
      // Auto-wrap check
      doc.text(`${item.brand} - ${item.name}`, 50, y, { width: 280 });
      doc.text(`${item.quantity}`, 350, y);
      doc.text(`₹${item.price.toFixed(2)}`, 400, y);
      doc.text(`₹${(item.price * item.quantity).toFixed(2)}`, 480, y);
      y += 30;
    });

    doc.strokeColor('#EAEAEC').moveTo(50, y).lineTo(550, y).stroke();
    y += 15;

    // Totals Section
    doc.fillColor(lightTextColor).text('Subtotal:', 380, y);
    doc.fillColor(darkTextColor).text(`₹${order.totalAmount.toFixed(2)}`, 480, y);
    y += 20;

    doc.fillColor(lightTextColor).text('GST (18% Included):', 380, y);
    doc.fillColor(darkTextColor).text(`₹${(order.totalAmount * 0.18).toFixed(2)}`, 480, y);
    y += 25;

    doc.fillColor(primaryColor).fontSize(12).text('Grand Total:', 380, y);
    doc.text(`₹${order.totalAmount.toFixed(2)}`, 480, y);

    // Footer note
    doc.fillColor(lightTextColor).fontSize(8).text('Thank you for shopping at Myntra Clone. This is a computer generated invoice and does not require signature.', 50, y + 60, { align: 'center', width: 500 });

    doc.end();
  } catch (error) {
    next(error);
  }
};

/**
 * Securely verify payment webhooks from Stripe/Razorpay
 * Prevents duplicate transactions and registers raw events for audit compliance
 */
exports.verifyPaymentWebhook = async (req, res, next) => {
  try {
    const signature = req.headers['x-razorpay-signature'] || req.headers['stripe-signature'];
    const mockSignature = req.headers['x-mock-signature'];
    const rawBody = JSON.stringify(req.body);

    // 1. Signature validation
    // In production, configure webhook secrets in process.env.WEBHOOK_SECRET
    const webhookSecret = process.env.WEBHOOK_SECRET || 'my_webhook_secret_key';
    
    let isValid = false;

    if (signature) {
      const expectedSignature = crypto
        .createHmac('sha256', webhookSecret)
        .update(rawBody)
        .digest('hex');
      
      // Protect against timing attacks using timingSafeEqual
      const sigBuffer = Buffer.from(signature);
      const expectedBuffer = Buffer.from(expectedSignature);
      if (sigBuffer.length === expectedBuffer.length) {
        isValid = crypto.timingSafeEqual(sigBuffer, expectedBuffer);
      }
    } else if (mockSignature && mockSignature === 'valid_sandbox_signature') {
      // Allow testing with mock header in development sandbox environment
      isValid = true;
    }

    if (!isValid) {
      console.error('Webhook signature mismatch. Verification failed.');
      return res.status(400).json({
        success: false,
        message: 'Invalid signature key verification failed.'
      });
    }

    // 2. Extract transaction parameters from payload
    const { event, payload } = req.body;
    // Schema structure of body payload: { event: 'payment.captured', eventId: 'evt_109283', payload: { orderId: '...', transactionId: '...' } }
    const eventId = req.body.eventId || `evt_${Date.now()}`;
    const orderId = payload?.orderId;
    const transactionId = payload?.transactionId;

    if (!orderId || !transactionId) {
      return res.status(400).json({
        success: false,
        message: 'orderId and transactionId are required fields in webhook payload.'
      });
    }

    // 3. Prevent duplicate transaction checks (Idempotency Audit)
    const existingAudit = await PaymentAuditEvent.findOne({ eventId });
    if (existingAudit) {
      console.log(`Payment Webhook Event ${eventId} was already processed. Skipping duplicate execution.`);
      return res.status(200).json({
        success: true,
        message: 'Event already processed'
      });
    }

    // 4. Save payment audit event
    const auditRecord = new PaymentAuditEvent({
      eventId,
      orderId,
      provider: signature ? (req.headers['stripe-signature'] ? 'stripe' : 'razorpay') : 'mock',
      eventType: event,
      payload
    });
    await auditRecord.save();

    // 5. Update Order Status in database
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order corresponding to webhook event not found.'
      });
    }

    if (event === 'payment.captured' || event === 'charge.succeeded') {
      order.paymentStatus = 'COMPLETED';
      order.status = 'PROCESSING';
      order.transactionId = transactionId;
      order.deliveryTimeline.push({
        status: 'PROCESSING',
        title: 'Payment Successful',
        description: 'Payment was verified securely via webhook signature.',
        timestamp: new Date()
      });
      await order.save();

      // Trigger success push notification
      await sendPushNotification(
        order.userId,
        'PAYMENT_SUCCESS',
        '💳 Payment Successful!',
        `Payment of ₹${order.totalAmount} for Invoice #${order.invoiceNumber} was processed successfully.`,
        { screen: 'OrderDetail', orderId: order._id.toString() },
        `payment_success_${order._id}`
      );

    } else if (event === 'payment.failed' || event === 'charge.failed') {
      order.paymentStatus = 'FAILED';
      order.status = 'PENDING'; // Keep order active so they can try paying again
      order.deliveryTimeline.push({
        status: 'PENDING',
        title: 'Payment Failed',
        description: 'Payment authorization failed at gateway processing.',
        timestamp: new Date()
      });
      await order.save();

      // Trigger failure push notification
      await sendPushNotification(
        order.userId,
        'PAYMENT_FAILURE',
        '⚠️ Payment Failed',
        `Transaction of ₹${order.totalAmount} failed. Tap to complete your order.`,
        { screen: 'OrderDetail', orderId: order._id.toString() },
        `payment_fail_${order._id}`
      );
    }

    res.status(200).json({
      success: true,
      message: 'Webhook processed and status updated.'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Seed Route to populate DB with dummy orders for evaluation presentation
 */
exports.seedOrders = async (req, res, next) => {
  try {
    const userId = getUserId(req);

    // Delete existing orders for this user to make seed clean
    await Order.deleteMany({ userId });

    const dummyOrders = [
      {
        userId,
        invoiceNumber: 'INV-2026-001',
        items: [
          {
            productId: 'prod_1',
            name: 'Roadster Mens Casual Shirt',
            brand: 'Roadster',
            price: 799,
            quantity: 2,
            imageUrl: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=400'
          },
          {
            productId: 'prod_2',
            name: 'Wrogn Slim Fit Jeans',
            brand: 'Wrogn',
            price: 1899,
            quantity: 1,
            imageUrl: 'https://images.unsplash.com/photo-1542272604-787c3835535d?w=400'
          }
        ],
        totalAmount: 3497,
        status: 'DELIVERED',
        paymentMethod: 'CARD',
        paymentStatus: 'COMPLETED',
        transactionId: 'txn_9823019',
        deliveryTimeline: [
          { status: 'PENDING', title: 'Order Confirmed', description: 'Order was placed successfully.', timestamp: new Date(Date.now() - 5*24*60*60*1000) },
          { status: 'PROCESSING', title: 'Packed & Dispatched', description: 'Item sorted at Gurgaon hub.', timestamp: new Date(Date.now() - 4*24*60*60*1000) },
          { status: 'SHIPPED', title: 'In Transit', description: 'Shipped via BlueDart airway bill #3482.', timestamp: new Date(Date.now() - 3*24*60*60*1000) },
          { status: 'OUT_FOR_DELIVERY', title: 'Out For Delivery', description: 'Driver Assigned (OTP: 7821)', timestamp: new Date(Date.now() - 2*24*60*60*1000) },
          { status: 'DELIVERED', title: 'Delivered', description: 'Package signed by resident.', timestamp: new Date(Date.now() - 2*24*60*60*1000) }
        ],
        createdAt: new Date(Date.now() - 5*24*60*60*1000)
      },
      {
        userId,
        invoiceNumber: 'INV-2026-002',
        items: [
          {
            productId: 'prod_3',
            name: 'HRX Mens Sports Running Shoe',
            brand: 'HRX',
            price: 2499,
            quantity: 1,
            imageUrl: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400'
          }
        ],
        totalAmount: 2499,
        status: 'PROCESSING',
        paymentMethod: 'UPI',
        paymentStatus: 'COMPLETED',
        transactionId: 'txn_7823901',
        deliveryTimeline: [
          { status: 'PENDING', title: 'Order Confirmed', description: 'Payment verified and order details locked.', timestamp: new Date(Date.now() - 1*24*60*60*1000) },
          { status: 'PROCESSING', title: 'Processing', description: 'Item undergoing quality checks.', timestamp: new Date() }
        ],
        createdAt: new Date(Date.now() - 1*24*60*60*1000)
      }
    ];

    const inserted = await Order.insertMany(dummyOrders);

    res.status(201).json({
      success: true,
      message: 'Database seeded with orders for evaluation.',
      data: inserted
    });
  } catch (error) {
    next(error);
  }
};
