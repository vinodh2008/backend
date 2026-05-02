const mongoose = require('mongoose');

const offerSchema = new mongoose.Schema({
  title: { type: String, required: true },
  emoji: { type: String, default: '🎊' },
  tagline: { type: String },
  description: { type: String },
  discount: { type: Number, required: true },
  category: { type: String, required: true },
  validTill: { type: Date },
  bannerColor: { type: String, default: '#F59E0B' },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Offer', offerSchema);
