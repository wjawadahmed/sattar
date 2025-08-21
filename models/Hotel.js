const mongoose = require('mongoose');

// Availability per date
const availabilitySchema = new mongoose.Schema({
  date: { type: Date, required: true },
  roomsAvailable: { type: Number, required: true }
}, { _id: false }); // no _id needed for availability

// Room type (Deluxe, Suite, etc.)
const roomTypeSchema = new mongoose.Schema({
  name: { type: String, required: true },
  pricePerNight: { type: Number, required: true },
  totalRooms: { type: Number, required: true },
  availability: [availabilitySchema] // daily availability
}, { _id: true });

// Hotel schema
const hotelSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // ref to User
  name: { type: String, required: true },
  description: { type: String },
  location: { type: String, required: true },
  amenities: [{ type: String }],
  images: [{ type: String }],
  roomTypes: [roomTypeSchema] // array of room types
}, { timestamps: true });

// Optional: helper method to populate owner automatically
hotelSchema.statics.getWithOwner = function () {
  return this.find().populate('owner', 'name email role _id');
};

const Hotel = mongoose.model('Hotel', hotelSchema);
module.exports = Hotel;