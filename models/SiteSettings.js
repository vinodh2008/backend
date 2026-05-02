const mongoose = require('mongoose');

const heroSlideSchema = new mongoose.Schema({
  imageUrl: { type: String, required: true },
  cloudinaryId: { type: String },
  title: { type: String, required: true },
  subtitle: { type: String, required: true },
  buttonText: { type: String, default: 'Shop Collection' }
});

const siteSettingsSchema = new mongoose.Schema({
  heroSlides: [heroSlideSchema],
  categoryImages: {
    men: { type: String, default: '' },
    footwear: { type: String, default: '' },
    accessories: { type: String, default: '' }
  },
  upiQrCodeUrl: { type: String, default: '' },
  upiQrCodeId: { type: String, default: '' }, // For cloudinary
  upiId: { type: String, default: '9993822286@upi' },
  instagramUrl: { type: String, default: 'https://instagram.com/kakinada_rajesh_fashion_store' },
  facebookUrl: { type: String, default: '' },
  logoUrl: { type: String, default: '' },
  logoId: { type: String, default: '' }, // For cloudinary
  footerTagline: { type: String, default: 'Your destination for the latest in men\'s fashion and elite accessories.' },
  contactEmail: { type: String, default: 'contact@kakinadarajesh.com' }
});

module.exports = mongoose.model('SiteSettings', siteSettingsSchema);
