const asyncHandler = require('express-async-handler');
const Product = require('../models/Product');
const User = require('../models/User');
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

// @desc    Get all products
// @route   GET /api/products
// @access  Public
// @desc    Get all products
// @route   GET /api/products
// @access  Public
const getProducts = asyncHandler(async (req, res) => {
  const products = await Product.find()
    .populate('seller', 'name email role sellerApplication');

  // Filter: only products with existing sellers/admins
  const filtered = products.filter(p => {
    if (!p.seller) return false; // seller deleted
    if (p.seller.role === 'seller' && p.seller.sellerApplication?.status !== 'approved') {
      return false; // seller rejected/pending
    }
    return true;
  });

  res.json(filtered);
});


// @desc    Get single product by id
// @route   GET /api/products/:id
// @access  Public
const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id)
    .populate('seller', 'name email role sellerApplication');

  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  // If seller deleted or not approved → hide product
  if (!product.seller || 
      (product.seller.role === 'seller' && product.seller.sellerApplication?.status !== 'approved')) {
    res.status(404);
    throw new Error('Product not found');
  }

  res.json(product);
});


// @desc    Create new product
// @route   POST /api/products
// @access  Seller (approved) / Admin
const createProduct = asyncHandler(async (req, res) => {
  // Check if user is seller and approved
  if (req.user.role === 'seller') {
    if (req.user.sellerApplication?.status !== 'approved') {
      res.status(403);
      throw new Error('Your seller application is not approved yet');
    }
  } else if (req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Only sellers or admins can create products');
  }

  const { name, description, price, category, stock } = req.body;

  let imageUrls = [];
  if (req.files && req.files.length > 0) {
    for (const file of req.files) {
      const url = await uploadToCloudinary(file.buffer, 'products');
      imageUrls.push(url);
    }
  }

  const product = await Product.create({
    seller: req.user._id,
    name,
    description,
    price,
    category,
    stock,
    images: imageUrls,
  });

  res.status(201).json(product);
});

// @desc    Update product
// @route   PUT /api/products/:id
// @access  Seller (approved) / Admin
const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  // only seller (approved) or admin can update
  if (req.user.role === 'seller') {
    if (req.user.sellerApplication?.status !== 'approved') {
      res.status(403);
      throw new Error('Your seller application is not approved yet');
    }
    if (product.seller.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Not authorized to update this product');
    }
  } else if (req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized');
  }

  // handle new images if uploaded
  let imageUrls = product.images; // keep existing
  if (req.files && req.files.length > 0) {
    imageUrls = [];
    for (const file of req.files) {
      const url = await uploadToCloudinary(file.buffer, 'products');
      imageUrls.push(url);
    }
  }

  Object.assign(product, req.body, { images: imageUrls });
  const updated = await product.save();
  res.json(updated);
});

// @desc    Delete product
// @route   DELETE /api/products/:id
// @access  Seller (approved) / Admin
const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  // only seller (approved) or admin can delete
  if (req.user.role === 'seller') {
    if (req.user.sellerApplication?.status !== 'approved') {
      res.status(403);
      throw new Error('Your seller application is not approved yet');
    }
    if (product.seller.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Not authorized to delete this product');
    }
  } else if (req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized');
  }

  await product.deleteOne();
  res.json({ message: 'Product removed' });
});

module.exports = { getProducts, getProductById, createProduct, updateProduct, deleteProduct };
