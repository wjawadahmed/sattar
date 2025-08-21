const mongoose = require('mongoose');

const discountSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['percentage', 'fixed'], // percentage = % off, fixed = amount off
    required: true,
  },
  value: { type: Number, required: true }, // e.g., 20% or 500 PKR
  startDate: { type: Date },  // optional: when discount starts
  endDate: { type: Date },    // optional: when discount ends
}, { _id: false });

const productSchema = new mongoose.Schema({
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  name: { type: String, required: true },
  description: String,
  price: { type: Number, required: true },  // base/original price
  category: String,
  images: [String],
  stock: { type: Number, default: 0 },

  discount: discountSchema,  // 👈 embedded discount info
}, { timestamps: true });

// ✅ Helper method to calculate final price
productSchema.methods.getFinalPrice = function () {
  let finalPrice = this.price;

  if (this.discount && this.discount.value > 0) {
    const now = new Date();

    // If time-limited, only apply if within range
    if ((!this.discount.startDate || now >= this.discount.startDate) &&
        (!this.discount.endDate || now <= this.discount.endDate)) {

      if (this.discount.type === 'percentage') {
        finalPrice = this.price - (this.price * (this.discount.value / 100));
      } else if (this.discount.type === 'fixed') {
        finalPrice = this.price - this.discount.value;
      }
    }
  }

  return finalPrice > 0 ? finalPrice : 0; // never go below 0
};

module.exports = mongoose.model('Product', productSchema);
