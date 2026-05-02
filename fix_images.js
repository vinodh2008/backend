require('dotenv').config();
const mongoose = require('mongoose');
const SiteSettings = require('./models/SiteSettings');

async function fixImages() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');
        const settings = await SiteSettings.findOne();
        if (settings && settings.heroSlides && settings.heroSlides.length > 0) {
            settings.heroSlides[0].imageUrl = 'https://images.unsplash.com/photo-1490578474895-699cd4e2cf59?auto=format&fit=crop&q=80&w=2000';
            settings.heroSlides[1].imageUrl = 'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&q=80&w=2000';
            await settings.save();
            console.log('Updated hero slides with reliable Unsplash URLs');
        } else {
            console.log('No settings or slides found to update');
        }
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

fixImages();
