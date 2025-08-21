const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const Product = require('../models/Product');
const Booking = require('../models/Booking');
const Hotel = require('../models/Hotel');

/* ---------------- SELLER MANAGEMENT ---------------- */

// Approve seller
const approveSeller = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const user = await User.findById(userId);
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }
  user.role = 'seller';
  user.sellerApplication.status = 'approved';
  await user.save();
  res.json({ message: 'Seller approved', user });
});

// Reject seller
const rejectSeller = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { reason } = req.body;
  const user = await User.findById(userId);
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }
  user.role = 'user';
  user.sellerApplication.status = 'rejected';
  user.sellerApplication.rejectionReason = reason || 'Not specified';
  await user.save();
  res.json({ message: 'Seller rejected', user });
});

/* ---------------- USER MANAGEMENT ---------------- */

// Get all users
const getAllUsers = asyncHandler(async (req, res) => {
  const users = await User.find().select('-password');
  res.json(users);
});

// Get all approved sellers
const getAllSellers = asyncHandler(async (req, res) => {
  const sellers = await User.find({ "sellerApplication.status": "approved" }).select("-password");
  if (!sellers.length) return res.status(404).json({ message: "No sellers found" });
  res.json(sellers);
});

// Get all pending sellers
const getPendingSellers = asyncHandler(async (req, res) => {
  const pendingSellers = await User.find({ "sellerApplication.status": "pending" }).select("-password");
  if (!pendingSellers.length) return res.status(404).json({ message: "No pending sellers found" });
  res.json(pendingSellers);
});

// Update a user
const updateUser = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const updates = req.body;
  const user = await User.findById(userId);
  if (!user) { res.status(404); throw new Error('User not found'); }
  Object.assign(user, updates);
  await user.save();
  res.json({ message: 'User updated', user });
});

// Delete a user and related data
const deleteUser = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const user = await User.findById(userId);
  if (!user) { res.status(404); throw new Error('User not found'); }

  if (user.role === 'seller') {
    await Product.deleteMany({ seller: user._id });
    await Hotel.deleteMany({ owner: user._id });
  }

  await user.deleteOne();
  res.json({ message: 'User and related data deleted' });
});

/* ---------------- PRODUCT MANAGEMENT ---------------- */

// Get all products
const getAllProducts = asyncHandler(async (req, res) => {
  const products = await Product.find().populate('seller', 'name email');
  res.json(products);
});

// Delete a product
const deleteProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const product = await Product.findById(id);
  if (!product) { res.status(404); throw new Error('Product not found'); }
  await product.deleteOne();
  res.json({ message: 'Product deleted' });
});

/* ---------------- HOTEL MANAGEMENT ---------------- */

// Get all hotels
// Get all hotels
const getAllHotels = asyncHandler(async (req, res) => {
  const hotels = await Hotel.find()
    .populate('owner', '_id name email role'); // ✅ always include _id
  res.json(hotels);
});

// Get all hotels with stats & owner info
// In your backend controller
// Get all hotels with stats & owner info
const getAllHotelsWithStats = asyncHandler(async (req, res) => {
  try {
    const hotels = await Hotel.find()
      .populate('owner', '_id name email role') // ✅ include _id
      .lean();

    const hotelsWithStats = await Promise.all(
      hotels.map(async (hotel) => {
        const hotelBookings = await Booking.find({ hotel: hotel._id }).lean();

        const commissionRate = 0.1;
        let totalEarnings = 0;
        let completedEarnings = 0;
        let upcomingEarnings = 0;

        hotelBookings.forEach((b) => {
          const commission = b.totalPrice * commissionRate;
          totalEarnings += commission;

          if (b.status === 'completed') completedEarnings += commission;
          else if (b.status === 'upcoming') upcomingEarnings += commission;
        });

        return {
          ...hotel,
          bookings: hotelBookings,
          totalEarnings,
          completedEarnings,
          upcomingEarnings,
        };
      })
    );

    res.json(hotelsWithStats);
  } catch (error) {
    console.error('Error fetching hotels with stats:', error);
    res.status(500).json({ error: 'Failed to fetch hotel statistics' });
  }
});

// Delete a hotel
const deleteHotel = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const hotel = await Hotel.findById(id);
  if (!hotel) { res.status(404); throw new Error('Hotel not found'); }
  await hotel.deleteOne();
  res.json({ message: 'Hotel deleted' });
});

/* ---------------- BOOKING MANAGEMENT ---------------- */

// Get all bookings
const getAllBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find()
    .populate('user', 'name email')
    .populate('hotel', 'name location');
  res.json(bookings);
});

// Delete a booking (restore availability)
const deleteBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const booking = await Booking.findById(id);
  if (!booking) { res.status(404); throw new Error('Booking not found'); }

  const hotel = await Hotel.findById(booking.hotel);
  if (hotel) {
    const roomType = hotel.roomTypes.find(rt => rt.name === booking.roomTypeName);
    if (roomType) {
      for (let d = new Date(booking.checkIn); d < booking.checkOut; d.setDate(d.getDate() + 1)) {
        const dateStr = d.toISOString().split('T')[0];
        const day = roomType.availability.find(a => a.date.toISOString().split('T')[0] === dateStr);
        if (day) day.roomsAvailable += booking.quantity;
      }
      await hotel.save();
    }
  }

  await booking.deleteOne();
  res.json({ message: 'Booking deleted and availability restored' });
});


module.exports = {
  approveSeller,
  rejectSeller,
  getAllUsers,
  getAllSellers,
  getPendingSellers,
  updateUser,
  deleteUser,
  getAllProducts,
  deleteProduct,
  getAllHotels,
  getAllHotelsWithStats,
  deleteHotel,
  getAllBookings,
  deleteBooking
};
