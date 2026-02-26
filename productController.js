const Product = require('../models/product');
const path = require('path');
const fs = require('fs');

// @desc    Add new product
// @route   POST /api/products
// @access  Private/Vendor
const addProduct = async (req, res) => {
  try {
    const {
      vendor_id,
      store_id,
      name,
      price,
      discount,
      category_id,
      sub_category_id,
      description,
      stock,
      tags
    } = req.body;

    // Validate required fields
    if (!vendor_id || !store_id || !name || !price || !category_id) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields: vendor_id, store_id, name, price, category_id'
      });
    }

    // Process uploaded images
    const images = req.files.map((file) => ({
      url: `/uploads/${path.basename(file.path)}`,
      filename: file.filename,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      uploadedAt: new Date()
    }));

    // Create product
    const product = new Product({
      vendor_id,
      store_id,
      name,
      price: parseFloat(price),
      discount: discount ? parseFloat(discount) : 0,
      category_id,
      sub_category_id: sub_category_id || undefined,
      images,
      description: description || undefined,
      stock: stock ? parseInt(stock) : 0,
      tags: tags ? (Array.isArray(tags) ? tags : [tags]) : []
    });

    // Save product
    await product.save();

    res.status(201).json({
      success: true,
      message: 'Product added successfully',
      data: {
        product: product,
        imageCount: product.images.length
      }
    });

  } catch (error) {
    console.error('Error adding product:', error);
    
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: messages
      });
    }

    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Duplicate field value entered'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error while adding product',
      error: error.message
    });
  }
};

// @desc    Get all products
// @route   GET /api/products
// @access  Public
const getAllProducts = async (req, res) => {
  try {
    const { page = 1, limit = 10, vendor_id, store_id, category_id, search } = req.query;

    const query = {};
    if (vendor_id) query.vendor_id = vendor_id;
    if (store_id) query.store_id = store_id;
    if (category_id) query.category_id = category_id;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const products = await Product.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Product.countDocuments(query);

    res.json({
      success: true,
      data: products,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get single product
// @route   GET /api/products/:id
// @access  Public
const getProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    res.json({ success: true, data: product });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// @desc    Update product
// @route   PUT /api/products/:id
// @access  Private
const updateProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    res.json({ success: true, data: product, message: 'Product updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// @desc    Delete product
// @route   DELETE /api/products/:id
// @access  Private
const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Delete associated images from filesystem
    for (const image of product.images) {
      const imagePath = path.join(__dirname, '../uploads', image.filename);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    await Product.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// @desc    Add more images to product
// @route   POST /api/products/:id/images
// @access  Private
const addImagesToProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Check if adding new images would exceed limit
    if (product.images.length + req.files.length > 5) {
      return res.status(400).json({
        success: false,
        message: `Cannot add ${req.files.length} images. Product already has ${product.images.length} images. Maximum allowed is 5.`
      });
    }

    const newImages = req.files.map((file) => ({
      url: `/uploads/${path.basename(file.path)}`,
      filename: file.filename,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      uploadedAt: new Date()
    }));

    product.images.push(...newImages);
    await product.save();

    res.json({ success: true, data: product, message: 'Images added successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// @desc    Remove image from product
// @route   DELETE /api/products/:id/images/:imageIndex
// @access  Private
const removeImageFromProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const imageIndex = parseInt(req.params.imageIndex);
    if (imageIndex < 0 || imageIndex >= product.images.length) {
      return res.status(400).json({ success: false, message: 'Invalid image index' });
    }

    // Delete image file from filesystem
    const imageToDelete = product.images[imageIndex];
    const imagePath = path.join(__dirname, '../uploads', imageToDelete.filename);
    if (fs.existsSync(imagePath)) {
      fs.unlinkSync(imagePath);
    }

    product.images.splice(imageIndex, 1);
    await product.save();

    res.json({ success: true, data: product, message: 'Image removed successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// @desc    Get products by vendor
// @route   GET /api/products/vendor/:vendor_id
// @access  Public
const getProductsByVendor = async (req, res) => {
  try {
    const products = await Product.find({ vendor_id: req.params.vendor_id });
    res.json({ success: true, data: products, count: products.length });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// @desc    Get products by category
// @route   GET /api/products/category/:category_id
// @access  Public
const getProductsByCategory = async (req, res) => {
  try {
    const products = await Product.find({ category_id: req.params.category_id });
    res.json({ success: true, data: products, count: products.length });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// @desc    Get products by store
// @route   GET /api/products/store/:store_id
// @access  Public
const getProductsByStore = async (req, res) => {
  try {
    const products = await Product.find({ store_id: req.params.store_id });
    res.json({ success: true, data: products, count: products.length });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

module.exports = {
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
};