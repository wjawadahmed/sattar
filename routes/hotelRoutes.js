const express = require('express');
const router = express.Router();
const { 
  getHotels, 
  getHotelById, 
  createHotel, 
  updateHotel, 
  deleteHotel 
} = require('../controllers/hotelController');
const { protect, authorizeRoles } = require('../middlewares/authMiddleware');
const { hotelUpload } = require('../utils/multer'); // ✅ use hotelUpload from multer.js

// Public routes
router.get('/', getHotels);
router.get('/:id', getHotelById);

// Seller/Admin routes
router.post(
  '/',
  protect,
  authorizeRoles('seller', 'admin'),
  hotelUpload,   // ✅ handle up to 5 images for hotel
  createHotel
);

router.put(
  '/:id',
  protect,
  authorizeRoles('seller', 'admin'),
  hotelUpload,   // ✅ allow updating hotel images
  updateHotel
);

router.delete('/:id', protect, authorizeRoles('seller', 'admin'), deleteHotel);

module.exports = router;
