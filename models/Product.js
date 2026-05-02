const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  price: { type: Number, required: true },
  category: { type: String, enum: ['Men', 'Footwear', 'Accessories'], required: true },
  inStock: { type: Boolean, default: true },
  quantity: { type: Number, default: 0 },
  lowStockThreshold: { type: Number, default: 5 },
  deliveryDays: { type: Number, default: 3 },
  appliedOffer: { type: mongoose.Schema.Types.ObjectId, ref: 'Offer' },
  appliedOfferDiscount: { type: Number, default: 0 },
  finalPrice: { type: Number },
  description: { type: String },
  images: [{ type: String }],
  cloudinaryIds: [{ type: String }],
  videoUrl: { type: String },
  videoCloudinaryId: { type: String },
  thumbnailUrl: { type: String },
  imageUrl: { type: String }, // Legacy
  cloudinaryId: { type: String }, // Legacy
  isFeatured: { type: Boolean, default: false },
  
  // NEW FIELDS
  sizes: [
    {
      label: { type: String },         // e.g. "7", "M", "XL", "Free Size", "38"
      sizeType: { type: String },      // "footwear" | "clothing" | "custom"
      quantity: { type: Number, default: 0 },
      priceAdjust: { type: Number, default: 0 }
    }
  ],
  bulkDiscount: {
    minQty: { type: Number, default: 0 },
    discountPct: { type: Number, default: 0 }
  },

  createdAt: { type: Date, default: Date.now }
}, {
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for total size quantity
productSchema.virtual('totalSizeQty').get(function() {
  if (!this.sizes || this.sizes.length === 0) return this.quantity;
  return this.sizes.reduce((acc, s) => acc + (s.quantity || 0), 0);
});

productSchema.pre('save', function(next) {
  // Auto-calculate finalPrice
  if (this.appliedOfferDiscount > 0) {
    this.finalPrice = Math.round(this.price - (this.price * this.appliedOfferDiscount / 100));
  } else {
    this.finalPrice = this.price;
  }

  // Update quantity from sizes if sizes array has entries
  if (this.sizes && this.sizes.length > 0) {
    this.quantity = this.sizes.reduce((acc, s) => acc + (s.quantity || 0), 0);
  }

  // Auto-update inStock
  if (this.quantity <= 0) {
    this.inStock = false;
  } else {
    this.inStock = true;
  }
  
  next();
});

module.exports = mongoose.model('Product', productSchema);
