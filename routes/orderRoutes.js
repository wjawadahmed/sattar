const express = require('express');
const router = express.Router();
const { createOrder, getMyOrders, getAllOrders, updateOrder } = require('../controllers/orderController');
const { protect, authorizeRoles } = require('../middlewares/authMiddleware');

router.post('/', protect, createOrder);
router.get('/me', protect, getMyOrders);
router.get('/', protect, authorizeRoles('admin'), getAllOrders);
router.put('/:id', protect, updateOrder);

module.exports = router;
