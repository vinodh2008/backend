const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  customerName: { type: String, required: true },
  customerPhone: { type: String, required: true }, // Simple validation to check against order
  rating: { type: Number, required: true, min: 1, max: 5 },
  reviewText: { type: String, required: true },
  isApproved: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Review', reviewSchema);
