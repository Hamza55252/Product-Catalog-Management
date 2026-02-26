const express = require('express');
const router = express.Router();
const { uploadProductImages } = require('../middleware/upload');
const {
  addProduct,
  getAllProducts,
  getProduct,
  updateProduct,
  deleteProduct,
  addImagesToProduct,
  removeImageFromProduct,
  getProductsByVendor,
  getProductsByCategory,
  getProductsByStore
} = require('../controllers/productController');

// @route   POST /api/products
// @desc    Add new product with images
// @access  Private
router.post('/', uploadProductImages, addProduct);

// @route   GET /api/products
// @desc    Get all products with filters and pagination
// @access  Public
router.get('/', getAllProducts);

// @route   GET /api/products/vendor/:vendor_id
// @desc    Get products by vendor
// @access  Public
router.get('/vendor/:vendor_id', getProductsByVendor);

// @route   GET /api/products/category/:category_id
// @desc    Get products by category
// @access  Public
router.get('/category/:category_id', getProductsByCategory);

// @route   GET /api/products/store/:store_id
// @desc    Get products by store
// @access  Public
router.get('/store/:store_id', getProductsByStore);

// @route   GET /api/products/:id
// @desc    Get single product
// @access  Public
router.get('/:id', getProduct);

// @route   PUT /api/products/:id
// @desc    Update product
// @access  Private
router.put('/:id', updateProduct);

// @route   DELETE /api/products/:id
// @desc    Delete product
// @access  Private
router.delete('/:id', deleteProduct);

// @route   POST /api/products/:id/images
// @desc    Add more images to product (max 5 total)
// @access  Private
router.post('/:id/images', uploadProductImages, addImagesToProduct);

// @route   DELETE /api/products/:id/images/:imageIndex
// @desc    Remove image from product
// @access  Private
router.delete('/:id/images/:imageIndex', removeImageFromProduct);

module.exports = router;