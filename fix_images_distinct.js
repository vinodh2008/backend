require('dotenv').config();
const mongoose = require('mongoose');
const SiteSettings = require('./models/SiteSettings');

async function fixImages() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');
        const settings = await SiteSettings.findOne();
        if (settings && settings.heroSlides && settings.heroSlides.length > 1) {
            settings.heroSlides[0].imageUrl = 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=80&w=2000'; // Red shoe
            settings.heroSlides[1].imageUrl = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=80&w=2000'; // White watch
            await settings.save();
            console.log('Updated hero slides with distinct images (Shoe and Watch)');
        }
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

fixImages();
