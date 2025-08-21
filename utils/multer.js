const multer = require('multer');

// Store files in memory so buffers can be uploaded directly to Cloudinary
const storage = multer.memoryStorage();

// Only allow images
const fileFilter = (req, file, cb) => {
  if (!file.mimetype.startsWith('image/')) {
    return cb(new Error('Only image files are allowed!'), false);
  }
  cb(null, true);
};

const upload = multer({ storage, fileFilter });

// Seller CNIC images
const sellerUpload = upload.fields([
  { name: 'cnicFrontImage', maxCount: 1 },
  { name: 'cnicBackImage', maxCount: 1 },
]);

// Product images (multiple)
const productUpload = upload.array('images', 5);

// Hotel images (multiple)
const hotelUpload = upload.array('images', 5);

module.exports = { upload, sellerUpload, productUpload, hotelUpload };
