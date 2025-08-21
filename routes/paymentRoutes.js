const express = require('express');
const router = express.Router();
const { createPaymentIntent, handleWebhook } = require('../controllers/paymentController');
const { protect } = require('../middlewares/authMiddleware');

// 🔹 Create PaymentIntent (buyer calls this to get client_secret)
// Protected route: user must be logged in
router.post('/stripe/create-payment-intent', protect, createPaymentIntent);

// 🔹 Stripe Webhook - requires raw body
// Note: use express.raw({ type: 'application/json' }) only for this route
router.post('/stripe/webhook', express.raw({ type: 'application/json' }), handleWebhook);

module.exports = router;
