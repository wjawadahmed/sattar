const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String },
  googleId: { type: String },
  role: { type: String, enum: ['user', 'seller', 'admin'], default: 'user' },

  // Profile info (for all users)
  profile: {
    avatar: { type: String, default: '' },
    bio: { type: String, default: '' },
    phone: { type: String, default: '' },
    address: { type: String, default: '' },
    socialLinks: {
      facebook: { type: String, default: '' },
      twitter: { type: String, default: '' },
      instagram: { type: String, default: '' },
      linkedin: { type: String, default: '' }
    }
  },

  // Seller application details
  sellerApplication: {
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    mobile: { type: String },
    cnicNumber: { type: String },
    cnicFrontImage: { type: String },
    cnicBackImage: { type: String },
    paymentMethod: { type: String, enum: ['easypaisa', 'jazzcash', 'bank'] },
    paymentAccountNumber: { type: String },
    rejectionReason: { type: String },
    stripeAccountId: { type: String }
  }
}, { timestamps: true });

// ✅ Hash password before save
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// ✅ Compare passwords
userSchema.methods.matchPassword = async function(entered) {
  return await bcrypt.compare(entered, this.password);
};

const User = mongoose.model('User', userSchema);
module.exports = User;