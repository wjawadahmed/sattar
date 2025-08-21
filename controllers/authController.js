const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const jwt = require('jsonwebtoken');

// Utility: Generate JWT
const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

// Utility: Send token in cookie + response
const sendTokenResponse = (user, res, statusCode = 200) => {
  const token = generateToken(user);

  // Set JWT in cookie
  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production', // only https in prod
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  // Send response with user info
  res.status(statusCode).json({
    success: true,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      profile: user.profile,
      sellerApplication: user.sellerApplication,
    },
    token, // optional: include if you still want frontend/localStorage support
  });
};

// @desc Register user
// @route POST /api/auth/register
// @access Public
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, profile, sellerApplication } = req.body;

  const exists = await User.findOne({ email });
  if (exists) {
    res.status(400);
    throw new Error('User already exists');
  }

  const user = new User({
    name,
    email,
    password,
    role: role || 'user',
  });

  // ✅ Save profile info if provided
  if (profile) {
    user.profile = { ...user.profile, ...profile };
  }

  // ✅ If role is seller, attach seller application
  if (role === 'seller') {
    if (
      !sellerApplication?.mobile ||
      !sellerApplication?.cnicNumber ||
      !sellerApplication?.cnicFrontImage ||
      !sellerApplication?.cnicBackImage ||
      !sellerApplication?.paymentMethod ||
      !sellerApplication?.paymentAccountNumber
    ) {
      res.status(400);
      throw new Error('All seller application fields are required for sellers');
    }

    user.sellerApplication = {
      ...sellerApplication,
      status: 'pending',
    };
  }

  await user.save();

  sendTokenResponse(user, res, 201);
});

// @desc Login user
// @route POST /api/auth/login
// @access Public
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (user && (await user.matchPassword(password))) {
    sendTokenResponse(user, res);
  } else {
    res.status(401);
    throw new Error('Invalid email or password');
  }
});

// @desc Get current logged in user
// @route GET /api/auth/me
// @access Private
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('-password');
  res.json(user);
});

module.exports = { register, login, getMe };
