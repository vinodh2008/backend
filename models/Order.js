const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  productName: { type: String, required: true },
  productPrice: { type: Number, required: true },
  productCategory: { type: String, required: true },
  
  customerName: { type: String, required: true },
  customerPhone: { type: String, required: true },
  customerEmail: { type: String, required: true },
  
  selectedSize: { type: String },
  quantity: { type: Number, default: 1 },
  
  address: { type: String, required: true },
  city: { type: String, required: true },
  district: { type: String, required: true },
  pincode: { type: String, required: true },
  state: { type: String, default: 'Andhra Pradesh' },
  
  paymentMethod: { type: String, enum: ['upi', 'razorpay'], required: true },
  transactionId: { type: String }, // For both UPI and Razorpay
  paymentScreenshotUrl: { type: String }, // Cloudinary URL for UPI
  paymentScreenshotId: { type: String }, // Cloudinary ID for UPI
  razorpayPaymentId: { type: String }, // For Razorpay
  
  orderStatus: { type: String, enum: ['pending', 'confirmed', 'shipped', 'delivered'], default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Order', orderSchema);
