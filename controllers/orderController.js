const asyncHandler = require('express-async-handler');
const Order = require('../models/Order');
const Product = require('../models/Product');

// POST /api/orders
const createOrder = asyncHandler(async (req, res) => {
  const { items } = req.body; // items: [{productId, qty}]
  if (!items || !items.length) {
    res.status(400);
    throw new Error('No items provided');
  }

  // build order items and calculate total
  const itemsDetailed = [];
  let total = 0;

  for (const it of items) {
    const product = await Product.findById(it.productId);
    if (!product) throw new Error('Product not found: ' + it.productId);

    // base price
    let finalPrice = product.price;

    // ✅ check if discount applies
    if (
      product.discount &&
      (!product.discount.startDate || new Date(product.discount.startDate) <= new Date()) &&
      (!product.discount.endDate || new Date(product.discount.endDate) >= new Date())
    ) {
      if (product.discount.type === 'percentage') {
        finalPrice = product.price - (product.price * product.discount.value) / 100;
      } else if (product.discount.type === 'flat') {
        finalPrice = product.price - product.discount.value;
      }
    }

    // ✅ reduce stock
    if (product.stock < it.qty) {
      res.status(400);
      throw new Error(`Not enough stock for ${product.name}`);
    }
    product.stock -= it.qty;
    await product.save();

    itemsDetailed.push({ product: product._id, qty: it.qty, price: finalPrice });
    total += finalPrice * it.qty;
  }

  const order = await Order.create({
    user: req.user._id,
    items: itemsDetailed,
    totalPrice: total,
    paid: false,
    status: 'pending'
  });

  res.status(201).json(order);
});

// GET /api/orders/me
const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).populate('items.product');
  res.json(orders);
});

// GET /api/orders (admin)
const getAllOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find().populate('items.product user');
  res.json(orders);
});

// PUT /api/orders/:id
const updateOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }

  order.status = req.body.status || order.status;
  if (typeof req.body.paid === 'boolean') order.paid = req.body.paid;
  order.paymentInfo = req.body.paymentInfo || order.paymentInfo;

  await order.save();
  res.json(order);
});

module.exports = { createOrder, getMyOrders, getAllOrders, updateOrder };
