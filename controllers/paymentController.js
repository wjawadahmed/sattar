const asyncHandler = require('express-async-handler');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const Booking = require('../models/Booking');
const Order = require('../models/Order');

// POST /api/payments/stripe/create-payment-intent
// body: { type: 'booking'|'order', id: <bookingId|orderId> }
const createPaymentIntent = asyncHandler(async (req, res) => {
  const { type, id } = req.body;
  if (!type || !id) {
    res.status(400);
    throw new Error('Missing type or id');
  }

  let amount = 0;
  let transferData = null;

  if (type === 'booking') {
    const booking = await Booking.findById(id).populate('hotel');
    if (!booking) throw new Error('Booking not found');
    amount = Math.round((booking.totalPrice || booking.hotel.pricePerNight * 1) * 100); // in cents

  } else if (type === 'order') {
    const order = await Order.findById(id);
    if (!order) throw new Error('Order not found');

    amount = Math.round(order.totalPrice * 100);

    if (!order.sellerStripeAccountId) {
      throw new Error('Seller Stripe account not connected');
    }

    transferData = {
      destination: order.sellerStripeAccountId, // seller Stripe account ID
    };

  } else {
    throw new Error('Invalid type');
  }

  const paymentIntent = await stripe.paymentIntents.create({
    amount,
    currency: 'usd',
    payment_method_types: ['card'],
    metadata: { type, id },
    ...(type === 'order' && {
      application_fee_amount: Math.round(amount * 0.10), // 10% to platform
      transfer_data: transferData,
    }),
  });

  res.json({ clientSecret: paymentIntent.client_secret });
});

// POST /api/payments/stripe/webhook
// NOTE: stripe webhook requires raw body; route must use express.raw
const handleWebhook = asyncHandler(async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.rawBody || req.body, sig, webhookSecret);
  } catch (err) {
    console.error('Webhook signature verification failed.', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  switch (event.type) {
    case 'payment_intent.succeeded':
      const pi = event.data.object;
      const type = pi.metadata.type;
      const id = pi.metadata.id;

      if (type === 'booking') {
        const booking = await Booking.findById(id);
        if (booking) {
          booking.paid = true;
          booking.status = 'confirmed';
          booking.paymentInfo = { stripePaymentIntent: pi.id };
          await booking.save();
        }

      } else if (type === 'order') {
        const order = await Order.findById(id);
        if (order) {
          order.paid = true;
          order.status = 'processing';
          order.paymentInfo = {
            stripePaymentIntent: pi.id,
            platformEarnings: Math.round(order.totalPrice * 0.10),
            sellerEarnings: Math.round(order.totalPrice * 0.90),
          };
          await order.save();
        }
      }
      break;

    default:
      console.log(`Unhandled event type ${event.type}`);
  }

  res.json({ received: true });
});

module.exports = { createPaymentIntent, handleWebhook };
