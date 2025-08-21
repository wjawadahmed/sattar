const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/authMiddleware');
const { sellerUpload } = require('../utils/multer'); // ✅ FIXED
const { registerSeller } = require('../controllers/sellerController');

// POST /api/seller/register
router.post('/register', protect, sellerUpload, registerSeller);

module.exports = router;
