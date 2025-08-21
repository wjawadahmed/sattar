const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // seller
  sellerStripeAccountId: { type: String, required: true }, // Stripe Connect account ID

  items: [
    {
      product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
      qty: { type: Number, required: true },
      price: { type: Number, required: true }
    }
  ],

  totalPrice: { type: Number, required: true },

  // ✅ Delivery address added
  deliveryAddress: {
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String },
    postalCode: { type: String, required: true },
    country: { type: String, required: true }
  },

  status: { 
    type: String, 
    enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled'], 
    default: 'pending' 
  },
  paid: { type: Boolean, default: false },

  paymentInfo: {
    stripePaymentIntent: String,
    platformEarnings: Number,
    sellerEarnings: Number
  }
}, { timestamps: true });

module.exports = mongoose.model('Order', orderSchema);
