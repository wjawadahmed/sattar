const express = require('express');
const router = express.Router();
const {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct
} = require('../controllers/productController');
const { protect, authorizeRoles } = require('../middlewares/authMiddleware');
const { productUpload } = require('../utils/multer');

// Public
router.get('/', getProducts);
router.get('/:id', getProductById);

// Protected (seller/admin only)
router.post(
  '/',
  protect,
  authorizeRoles('seller', 'admin'),
  productUpload,
  createProduct
);

router.put(
  '/:id',
  protect,
  authorizeRoles('seller', 'admin'),
  productUpload,
  updateProduct
);

router.delete(
  '/:id',
  protect,
  authorizeRoles('seller', 'admin'),
  deleteProduct
);

module.exports = router;
