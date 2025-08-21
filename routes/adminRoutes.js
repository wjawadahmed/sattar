const express = require('express');
const {
  approveSeller,
  rejectSeller,
  getAllUsers,
  getPendingSellers,
  getAllSellers,
  updateUser,
  deleteUser,
  getAllProducts,
  deleteProduct,
  getAllHotels,
  deleteHotel,
  getAllBookings,
  deleteBooking,
  getAllHotelsWithStats // ✅ new
} = require('../controllers/adminController');
const { protect, adminOnly } = require('../middlewares/authMiddleware');

const router = express.Router();

// ================= SELLER MANAGEMENT =================
router.get('/pending-sellers', protect, adminOnly, getPendingSellers);
router.put('/approve-seller/:userId', protect, adminOnly, approveSeller);
router.put('/reject-seller/:userId', protect, adminOnly, rejectSeller);
router.get('/sellers', protect, adminOnly, getAllSellers);

// ================= USER MANAGEMENT =================
router.get('/users', protect, adminOnly, getAllUsers);
router.put('/users/:userId', protect, adminOnly, updateUser);
router.delete('/users/:userId', protect, adminOnly, deleteUser);

// ================= PRODUCT MANAGEMENT =================
router.get('/products', protect, adminOnly, getAllProducts);
router.delete('/products/:id', protect, adminOnly, deleteProduct);

// ================= HOTEL MANAGEMENT =================
router.get('/hotels', protect, adminOnly, getAllHotels);
router.get('/hotels/stats', protect, adminOnly, getAllHotelsWithStats); // ✅ new

router.delete('/hotels/:id', protect, adminOnly, deleteHotel);

// ================= BOOKING MANAGEMENT =================
router.get('/bookings', protect, adminOnly, getAllBookings);
router.delete('/bookings/:id', protect, adminOnly, deleteBooking);

module.exports = router;
