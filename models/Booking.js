const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    hotel: { type: mongoose.Schema.Types.ObjectId, ref: 'Hotel', required: true },

    roomTypeId: { type: mongoose.Schema.Types.ObjectId, required: true }, // ✅ link to subdocument in Hotel
    roomTypeName: { type: String, required: true }, // ✅ keep readable copy

    checkIn: { type: Date, required: true },
    checkOut: { type: Date, required: true },
    quantity: { type: Number, required: true }, // ✅ how many rooms booked

    totalPrice: { type: Number, required: true },

    status: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled'],
      default: 'pending',
    },

    paid: { type: Boolean, default: false },
    paymentInfo: {
      id: String,
      method: String,
      amount: Number,
      currency: String,
      status: String,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Booking', bookingSchema);
