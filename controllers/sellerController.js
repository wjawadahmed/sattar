const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const cloudinary = require('../config/cloudinary');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

// @desc    Register seller application (upgrade user -> seller)
// @route   POST /api/sellers/register
// @access  Private
const registerSeller = asyncHandler(async (req, res) => {
  const { mobile, cnicNumber, paymentMethod, paymentAccountNumber, profile } = req.body;

  if (!mobile || !cnicNumber || !paymentMethod || !paymentAccountNumber) {
    res.status(400);
    throw new Error('All fields are required');
  }

  // Upload CNIC images to Cloudinary
  let cnicFrontUrl = null;
  let cnicBackUrl = null;

  if (req.files?.cnicFrontImage) {
    const uploadFront = await cloudinary.uploader.upload(
      req.files.cnicFrontImage[0].path,
      { folder: 'sellers/cnic' }
    );
    cnicFrontUrl = uploadFront.secure_url;
  }

  if (req.files?.cnicBackImage) {
    const uploadBack = await cloudinary.uploader.upload(
      req.files.cnicBackImage[0].path,
      { folder: 'sellers/cnic' }
    );
    cnicBackUrl = uploadBack.secure_url;
  }

  if (!cnicFrontUrl || !cnicBackUrl) {
    res.status(400);
    throw new Error('CNIC front and back images are required');
  }

  // ✅ Create a Stripe Express account for the seller
  const account = await stripe.accounts.create({
    type: 'express',
    country: 'PK', // adjust for your region
    email: req.user.email,
    capabilities: {
      card_payments: { requested: true },
      transfers: { requested: true },
    },
  });

  // Update profile info if provided
  if (profile) {
    req.user.profile = {
      ...req.user.profile,
      ...profile, // merge with existing profile
    };
  }

  // Attach seller application + change role
  req.user.role = 'seller'; // ✅ promote user to seller
  req.user.sellerApplication = {
    status: 'pending',
    mobile,
    cnicNumber,
    cnicFrontImage: cnicFrontUrl,
    cnicBackImage: cnicBackUrl,
    paymentMethod,
    paymentAccountNumber,
    stripeAccountId: account.id,
  };

  await req.user.save();

  res.json({
    message: 'Seller application submitted. Waiting for admin approval.',
    profile: req.user.profile,
    sellerApplication: req.user.sellerApplication,
  });
});

module.exports = { registerSeller };
