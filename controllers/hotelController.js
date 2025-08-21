const asyncHandler = require('express-async-handler');
const Hotel = require('../models/Hotel');
const cloudinary = require('../config/cloudinary');

// helper to upload buffer -> cloudinary
const uploadToCloudinary = (fileBuffer, folder) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder }, (err, result) => {
      if (err) reject(err);
      else resolve(result.secure_url);
    });
    stream.end(fileBuffer);
  });
};

// GET /api/hotels
const getHotels = asyncHandler(async (req, res) => {
  const hotels = await Hotel.find().populate('owner', 'name email role _id');
  res.json(hotels);
});

// GET /api/hotels/:id
const getHotelById = asyncHandler(async (req, res) => {
  const hotel = await Hotel.findById(req.params.id).populate('owner', 'name email role _id');
  if (!hotel) {
    res.status(404);
    throw new Error('Hotel not found');
  }
  res.json(hotel);
});

// POST /api/hotels
const createHotel = asyncHandler(async (req, res) => {
  let { name, description, location, amenities, roomTypes } = req.body;

  // Parse JSON fields coming from form-data
  if (amenities && typeof amenities === 'string') {
    try {
      amenities = JSON.parse(amenities);
    } catch {
      amenities = [];
    }
  }

  if (roomTypes && typeof roomTypes === 'string') {
    try {
      roomTypes = JSON.parse(roomTypes);
    } catch {
      roomTypes = [];
    }
  }

  // Upload images to Cloudinary
  let imageUrls = [];
  if (req.files && req.files.length > 0) {
    for (const file of req.files) {
      const url = await uploadToCloudinary(file.buffer, 'hotels');
      imageUrls.push(url);
    }
  }

  const hotel = await Hotel.create({
    owner: req.user._id,
    name,
    description,
    location,
    amenities,
    roomTypes,
    images: imageUrls,
  });

  res.status(201).json(hotel);
});

// PUT /api/hotels/:id
const updateHotel = asyncHandler(async (req, res) => {
  const hotel = await Hotel.findById(req.params.id);
  if (!hotel) {
    res.status(404);
    throw new Error('Hotel not found');
  }

  // only owner or admin can update
  if (hotel.owner && hotel.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized to update hotel');
  }

  let { amenities, roomTypes } = req.body;

  // Parse JSON fields
  if (amenities && typeof amenities === 'string') {
    try {
      amenities = JSON.parse(amenities);
    } catch {
      amenities = hotel.amenities; // keep old if parsing fails
    }
  }

  if (roomTypes && typeof roomTypes === 'string') {
    try {
      roomTypes = JSON.parse(roomTypes);
    } catch {
      roomTypes = hotel.roomTypes; // keep old if parsing fails
    }
  }

  // Upload new images if provided
  let imageUrls = hotel.images;
  if (req.files && req.files.length > 0) {
    imageUrls = [];
    for (const file of req.files) {
      const url = await uploadToCloudinary(file.buffer, 'hotels');
      imageUrls.push(url);
    }
  }

  Object.assign(hotel, req.body, { amenities, roomTypes, images: imageUrls });
  const updated = await hotel.save();
  res.json(updated);
});

// DELETE /api/hotels/:id
const deleteHotel = asyncHandler(async (req, res) => {
  const hotel = await Hotel.findById(req.params.id);
  if (!hotel) {
    res.status(404);
    throw new Error('Hotel not found');
  }

  if (hotel.owner && hotel.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized to delete hotel');
  }

  await hotel.deleteOne();
  res.json({ message: 'Hotel removed' });
});

// GET availability
const getAvailability = asyncHandler(async (req, res) => {
  const { hotelId, roomTypeId } = req.params;
  const hotel = await Hotel.findById(hotelId);
  if (!hotel) throw new Error('Hotel not found');

  const roomType = hotel.roomTypes.id(roomTypeId);
  if (!roomType) throw new Error('Room type not found');

  res.json(roomType.availability);
});

module.exports = {
  getHotels,
  getHotelById,
  createHotel,
  updateHotel,
  deleteHotel,
  getAvailability,
};
