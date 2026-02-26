const mongoose = require('mongoose');
const path = require('path');

const imageSchema = new mongoose.Schema({
  url: {
    type: String,
    required: true
  },
  filename: {
    type: String,
    required: true
  },
  originalName: {
    type: String,
    required: true
  },
  mimeType: {
    type: String,
    required: true
  },
  size: {
    type: Number,
    required: true
  },
  uploadedAt: {
    type: Date,
    default: Date.now
  }
});

const productSchema = new mongoose.Schema({
  vendor_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    required: [true, 'Vendor ID is required'],
    index: true
  },
  store_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Store',
    required: [true, 'Store ID is required'],
    index: true
  },
  name: {
    type: String,
    required: [true, 'Product name is required'],
    trim: true,
    maxlength: [200, 'Product name cannot exceed 200 characters'],
    minlength: [3, 'Product name must be at least 3 characters']
  },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative']
  },
  discount: {
    type: Number,
    default: 0,
    min: [0, 'Discount cannot be negative'],
    max: [100, 'Discount cannot exceed 100%']
  },
  category_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: [true, 'Category ID is required'],
    index: true
  },
  sub_category_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SubCategory',
    index: true
  },
  images: {
    type: [imageSchema],
    validate: [
      {
        validator: function(images) {
          return images.length <= 5;
        },
        message: 'Product cannot have more than 5 images'
      },
      {
        validator: function(images) {
          return images.length >= 1;
        },
        message: 'Product must have at least 1 image'
      }
    ]
  },
  isActive: {
    type: Boolean,
    default: true
  },
  stock: {
    type: Number,
    default: 0,
    min: [0, 'Stock cannot be negative']
  },
  description: {
    type: String,
    maxlength: [5000, 'Description cannot exceed 5000 characters']
  },
  sku: {
    type: String,
    unique: true,
    sparse: true
  },
  tags: [{
    type: String,
    trim: true
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for discounted price
productSchema.virtual('discountedPrice').get(function() {
  if (this.discount > 0) {
    return this.price - (this.price * this.discount / 100);
  }
  return this.price;
});

// Virtual for primary image
productSchema.virtual('primaryImage').get(function() {
  if (this.images && this.images.length > 0) {
    return this.images[0].url;
  }
  return null;
});

// Index for search functionality
productSchema.index({ name: 'text', description: 'text' });

// Pre-save middleware to generate SKU if not provided
productSchema.pre('save', async function(next) {
  if (!this.sku) {
    const timestamp = Date.now().toString(36).toUpperCase();
    const randomStr = Math.random().toString(36).substring(2, 8).toUpperCase();
    this.sku = `PRD-${timestamp}-${randomStr}`;
  }
  next();
});

// Static method to check image count constraint
productSchema.statics.validateImageCount = function(count) {
  return count >= 1 && count <= 5;
};

// Instance method to add image
productSchema.methods.addImage = function(imageData) {
  if (this.images.length >= 5) {
    throw new Error('Product already has maximum 5 images');
  }
  this.images.push(imageData);
  return this.save();
};

// Instance method to remove image
productSchema.methods.removeImage = function(imageIndex) {
  if (imageIndex < 0 || imageIndex >= this.images.length) {
    throw new Error('Invalid image index');
  }
  this.images.splice(imageIndex, 1);
  return this.save();
};

module.exports = mongoose.model('Product', productSchema);