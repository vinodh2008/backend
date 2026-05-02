require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const multer = require('multer');
const { v2: cloudinary } = require('cloudinary');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const Product = require('./models/Product');
const Offer = require('./models/Offer');
const Order = require('./models/Order');
const Review = require('./models/Review');
const SiteSettings = require('./models/SiteSettings');

const app = express();
app.use(cors());
app.use(express.json());

// Set permissive CSP for development
app.use((req, res, next) => {
  res.setHeader(
    'Content-Security-Policy',
    "default-src * 'unsafe-inline' 'unsafe-eval' data: blob:; img-src * data: blob:; style-src * 'unsafe-inline'; font-src * data:;"
  );
  next();
});

// 1. DATABASE CONNECTION
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch((err) => console.error('❌ MongoDB Connection Error:', err));

const jwt = require('jsonwebtoken');

const authAdmin = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Unauthorized' });
  try {
    jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
    next();
  } catch (err) {
    res.status(401).json({ message: 'Invalid token' });
  }
};

// 2. CLOUDINARY CONFIG
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: async (req, file) => {
    if (file.fieldname === 'video') {
      return {
        folder: 'kakinada-rajesh-store/videos',
        resource_type: 'video',
        allowed_formats: ['mp4', 'mov', 'webm']
      };
    }
    return {
      folder: 'kakinada-rajesh-store/products',
      allowed_formats: ['jpg', 'png', 'jpeg', 'webp']
    };
  },
});

const upload = multer({ storage: storage, limits: { fileSize: 50 * 1024 * 1024 } }); // 50MB limit

// 3. API ROUTES

// --- PRODUCTS ---
app.get('/api/products', async (req, res) => {
  try {
    const products = await Product.find().populate('appliedOffer').sort({ createdAt: -1 });
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/products/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate('appliedOffer');
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/admin/products', authAdmin, upload.fields([{ name: 'images' }, { name: 'video', maxCount: 1 }]), async (req, res) => {
  try {
    const { name, price, category, inStock, description, quantity, deliveryDays, appliedOffer, appliedOfferDiscount } = req.body;
    
    // Handle Images - safely access req.files (can be undefined if no files uploaded)
    const imageFiles = (req.files && req.files['images']) || [];
    const images = imageFiles.map(file => file.path);
    const cloudinaryIds = imageFiles.map(file => file.filename);
    const thumbnailUrl = images.length > 0 ? images[0] : '';

    // Handle Video - safely access req.files
    const videoFile = (req.files && req.files['video']) ? req.files['video'][0] : null;
    const videoUrl = videoFile ? videoFile.path : '';
    const videoCloudinaryId = videoFile ? videoFile.filename : '';

    const newProduct = new Product({
      name,
      price: Number(price),
      category,
      inStock: inStock === 'true',
      isFeatured: req.body.isFeatured === 'true',
      description,
      quantity: quantity ? parseInt(quantity) : 0,
      deliveryDays: deliveryDays ? parseInt(deliveryDays) : 3,
      appliedOffer: appliedOffer || null,
      appliedOfferDiscount: appliedOfferDiscount ? Number(appliedOfferDiscount) : 0,
      images,
      cloudinaryIds,
      thumbnailUrl,
      videoUrl,
      videoCloudinaryId,
      // Fallback for single image code if needed temporarily
      imageUrl: thumbnailUrl,
      cloudinaryId: cloudinaryIds.length > 0 ? cloudinaryIds[0] : '',

      // NEW FIELDS
      sizes: req.body.sizes ? JSON.parse(req.body.sizes) : [],
      bulkDiscount: req.body.bulkDiscount ? JSON.parse(req.body.bulkDiscount) : { minQty: 0, discountPct: 0 }
    });
    
    const savedProduct = await newProduct.save();
    res.status(201).json(savedProduct);
  } catch (error) {
    console.error('❌ Product creation error:', error.message);
    console.error('Stack:', error.stack);
    res.status(400).json({ message: error.message });
  }
});

// QUICK UPDATE QUANTITY
app.patch('/api/admin/products/:id/quantity', authAdmin, async (req, res) => {
  try {
    const { action, value } = req.body; // action: 'increment' | 'decrement' | 'set'
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const val = parseInt(value) || 1;

    if (action === 'increment') product.quantity += val;
    else if (action === 'decrement') product.quantity = Math.max(0, product.quantity - val);
    else if (action === 'set') product.quantity = Math.max(0, val);

    await product.save(); // pre-save hook will update inStock
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.patch('/api/admin/products/:id/sizes', authAdmin, async (req, res) => {
  try {
    const { sizes } = req.body;
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    product.sizes = sizes;
    await product.save();
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.patch('/api/admin/products/:id/bulkdiscount', authAdmin, async (req, res) => {
  try {
    const { minQty, discountPct } = req.body;
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    product.bulkDiscount = { minQty: Number(minQty), discountPct: Number(discountPct) };
    await product.save();
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.delete('/api/admin/products/:id', authAdmin, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    // Remove images from Cloudinary
    if (product.cloudinaryIds && product.cloudinaryIds.length > 0) {
      for (const id of product.cloudinaryIds) {
        await cloudinary.uploader.destroy(id);
      }
    } else if (product.cloudinaryId) {
      // Legacy fallback
      await cloudinary.uploader.destroy(product.cloudinaryId);
    }

    // Remove video from Cloudinary
    if (product.videoCloudinaryId) {
      await cloudinary.uploader.destroy(product.videoCloudinaryId, { resource_type: 'video' });
    }

    // Remove from DB
    await Product.findByIdAndDelete(req.params.id);

    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// --- OFFERS ---
app.get('/api/offers', async (req, res) => {
  try {
    const offers = await Offer.find().sort({ createdAt: -1 });
    res.json(offers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/offers/active', async (req, res) => {
  try {
    const offers = await Offer.find({ isActive: true }).sort({ createdAt: -1 });
    res.json(offers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/admin/offers', authAdmin, async (req, res) => {
  try {
    const offer = new Offer(req.body);
    const savedOffer = await offer.save();
    res.status(201).json(savedOffer);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.put('/api/admin/offers/:id', authAdmin, async (req, res) => {
  try {
    const offer = await Offer.findById(req.params.id);
    if (!offer) return res.status(404).json({ message: 'Offer not found' });
    
    offer.isActive = !offer.isActive;
    await offer.save();
    res.json(offer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.delete('/api/admin/offers/:id', authAdmin, async (req, res) => {
  try {
    await Offer.findByIdAndDelete(req.params.id);
    res.json({ message: 'Offer deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// --- ORDERS ---
app.post('/api/orders', upload.single('paymentScreenshot'), async (req, res) => {
  try {
    const orderData = req.body;
    if (req.file) {
      orderData.paymentScreenshotUrl = req.file.path;
      orderData.paymentScreenshotId = req.file.filename;
    }
    const newOrder = new Order(orderData);
    const savedOrder = await newOrder.save();

    // Reduce product quantity
    const product = await Product.findById(orderData.productId);
    if (product) {
      const qtyToReduce = parseInt(orderData.quantity) || 1;
      
      // Reduce main quantity
      product.quantity = Math.max(0, product.quantity - qtyToReduce);
      
      // If a size was selected, reduce size-specific quantity
      if (orderData.selectedSize && product.sizes && product.sizes.length > 0) {
        const sizeIndex = product.sizes.findIndex(s => s.label === orderData.selectedSize);
        if (sizeIndex !== -1) {
          product.sizes[sizeIndex].quantity = Math.max(0, product.sizes[sizeIndex].quantity - qtyToReduce);
        }
      }

      if (product.quantity <= 0) {
        product.inStock = false;
      }
      await product.save();
    }

    res.status(201).json(savedOrder);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.get('/api/admin/orders', authAdmin, async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.put('/api/admin/orders/:id/status', authAdmin, async (req, res) => {
  try {
    const { orderStatus } = req.body;
    const order = await Order.findByIdAndUpdate(req.params.id, { orderStatus }, { new: true });
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// --- REVIEWS ---
app.post('/api/reviews', async (req, res) => {
  try {
    const review = new Review(req.body);
    const savedReview = await review.save();
    res.status(201).json(savedReview);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.get('/api/reviews/approved', async (req, res) => {
  try {
    const reviews = await Review.find({ isApproved: true }).sort({ createdAt: -1 });
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/admin/reviews/pending', authAdmin, async (req, res) => {
  try {
    const reviews = await Review.find({ isApproved: false }).sort({ createdAt: -1 });
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.put('/api/admin/reviews/:id/approve', authAdmin, async (req, res) => {
  try {
    const review = await Review.findByIdAndUpdate(req.params.id, { isApproved: true }, { new: true });
    res.json(review);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.delete('/api/admin/reviews/:id', authAdmin, async (req, res) => {
  try {
    await Review.findByIdAndDelete(req.params.id);
    res.json({ message: 'Review deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// --- SITE SETTINGS ---
app.get('/api/settings', async (req, res) => {
  try {
    let settings = await SiteSettings.findOne();
    if (!settings) {
      settings = await SiteSettings.create({});
    }
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// A robust update route for site settings
app.put('/api/admin/settings', authAdmin, upload.any(), async (req, res) => {
  try {
    let settings = await SiteSettings.findOne();
    if (!settings) {
      settings = new SiteSettings();
    }

    // Handle normal text fields
    if (req.body.upiId) settings.upiId = req.body.upiId;
    if (req.body.instagramUrl) settings.instagramUrl = req.body.instagramUrl;
    if (req.body.facebookUrl) settings.facebookUrl = req.body.facebookUrl;
    if (req.body.footerTagline) settings.footerTagline = req.body.footerTagline;
    if (req.body.contactEmail) settings.contactEmail = req.body.contactEmail;
    
    // Handle category images from body if they are string URLs
    if (req.body.categoryImages) {
        settings.categoryImages = JSON.parse(req.body.categoryImages);
    }
    
    // Handle hero slides
    if (req.body.heroSlides) {
        settings.heroSlides = JSON.parse(req.body.heroSlides);
    }

    // Handle file uploads
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        if (file.fieldname === 'upiQrCode') {
          if (settings.upiQrCodeId) await cloudinary.uploader.destroy(settings.upiQrCodeId);
          settings.upiQrCodeUrl = file.path;
          settings.upiQrCodeId = file.filename;
        } else if (file.fieldname === 'logoImage') {
          if (settings.logoId) await cloudinary.uploader.destroy(settings.logoId);
          settings.logoUrl = file.path;
          settings.logoId = file.filename;
        }
      }
    }

    await settings.save();
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;
  if (username === process.env.ADMIN_USERNAME && password === process.env.ADMIN_PASSWORD) {
    const token = jwt.sign({ role: 'admin' }, process.env.JWT_SECRET || 'fallback_secret', { expiresIn: '24h' });
    res.json({ token });
  } else {
    res.status(401).json({ message: 'Invalid credentials' });
  }
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('❌ Global Error:', err.message);
  console.error(err.stack);
  res.status(500).json({ message: err.message || 'Something went wrong on the server' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
