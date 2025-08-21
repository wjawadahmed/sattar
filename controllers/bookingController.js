const asyncHandler = require('express-async-handler');
const Booking = require('../models/Booking');
const Hotel = require('../models/Hotel');

// POST /api/bookings
const createBooking = asyncHandler(async (req, res) => {
  const { hotelId, roomTypeId, checkIn, checkOut, quantity } = req.body;

  if (!hotelId || !roomTypeId || !checkIn || !checkOut || !quantity) {
    res.status(400);
    throw new Error('Missing fields');
  }

  const hotel = await Hotel.findById(hotelId);
  if (!hotel) {
    res.status(404);
    throw new Error('Hotel not found');
  }

  const roomType = hotel.roomTypes.id(roomTypeId);
  if (!roomType) {
    res.status(404);
    throw new Error('Room type not found');
  }

  const ci = new Date(checkIn);
  const co = new Date(checkOut);
  if (co <= ci) {
    res.status(400);
    throw new Error('Invalid date range');
  }

  // Loop through each date
  for (let d = new Date(ci); d < co; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().split('T')[0];
    let day = roomType.availability.find(
      (a) => a.date.toISOString().split('T')[0] === dateStr
    );

    // Initialize availability if not set
    if (!day) {
      day = { date: new Date(dateStr), roomsAvailable: roomType.totalRooms };
      roomType.availability.push(day);
    }

    // Check if enough rooms available
    if (day.roomsAvailable < quantity) {
      res.status(400);
      throw new Error(`Not enough rooms on ${dateStr}`);
    }

    // Decrement availability
    day.roomsAvailable -= quantity;
  }

  await hotel.save();

  // Calculate total price
  const nights = Math.round((co - ci) / (1000 * 60 * 60 * 24));
  const total = nights * roomType.pricePerNight * quantity;

  const booking = await Booking.create({
    user: req.user._id,
    hotel: hotel._id,

    roomTypeId: roomType._id,   // ✅ store reference
    roomTypeName: roomType.name, // ✅ keep readable name

    checkIn: ci,
    checkOut: co,
    quantity,
    totalPrice: total,
    status: 'pending',
    paid: false,
  });

  res.status(201).json(booking);
});

// GET /api/bookings/me
const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id }).populate('hotel');
  res.json(bookings);
});

// GET /api/bookings
const getAllBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find().populate('hotel user');
  res.json(bookings);
});

// PUT /api/bookings/:id (update status or mark paid)
const updateBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    res.status(404);
    throw new Error('Booking not found');
  }
  if (
    booking.user.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    res.status(403);
    throw new Error('Not authorized');
  }

  booking.status = req.body.status || booking.status;
  if (typeof req.body.paid === 'boolean') booking.paid = req.body.paid;
  booking.paymentInfo = req.body.paymentInfo || booking.paymentInfo;

  const updated = await booking.save();
  res.json(updated);
});

// DELETE /api/bookings/:id
const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    res.status(404);
    throw new Error('Booking not found');
  }
  if (
    booking.user.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    res.status(403);
    throw new Error('Not authorized');
  }

  booking.status = 'cancelled';
  await booking.save();

  // Restore availability
  const hotel = await Hotel.findById(booking.hotel);
  const roomType = hotel.roomTypes.id(booking.roomTypeId);

  for (let d = new Date(booking.checkIn); d < booking.checkOut; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().split('T')[0];
    const day = roomType.availability.find(
      (a) => a.date.toISOString().split('T')[0] === dateStr
    );
    if (day) {
      day.roomsAvailable += booking.quantity;
    }
  }

  await hotel.save();
  res.json({ message: 'Booking cancelled and availability restored' });
});

module.exports = {
  createBooking,
  getMyBookings,
  getAllBookings,
  updateBooking,
  cancelBooking,
};
