const express = require('express');
const router = express.Router();
const { createBooking, getMyBookings, getAllBookings, updateBooking, cancelBooking } = require('../controllers/bookingController');
const { protect, authorizeRoles } = require('../middlewares/authMiddleware');

router.post('/', protect, createBooking);
router.get('/me', protect, getMyBookings);
router.get('/', protect, authorizeRoles('admin'), getAllBookings);
router.put('/:id', protect, updateBooking);
router.delete('/:id', protect, cancelBooking);

module.exports = router;
