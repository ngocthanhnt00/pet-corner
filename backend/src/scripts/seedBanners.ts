import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from '../database/db.js';
import { cloudinary } from '../config/cloudinary.config.js';
import bannerModel from '../models/banner.model.js';
import { BannerStatus } from '../enums/banner.enum.js';

dotenv.config();

const BANNER_COUNT = 5;

const seedBanners = async () => {
  try {
    await connectDB();

    const existing = await bannerModel.countDocuments();
    if (existing > 0) {
      console.log(`Đã có ${existing} banner trong DB, bỏ qua seed.`);
      await mongoose.disconnect();
      process.exit(0);
    }

    for (let i = 1; i <= BANNER_COUNT; i++) {
      const localPath = path.join(__dirname, '../../../frontend_react/public/images/banners', `${i}.png`);
      console.log(`Đang upload ${localPath} lên Cloudinary...`);

      const result = await cloudinary.uploader.upload(localPath, {
        folder: 'uploads/banners',
        public_id: `banner_seed_${i}_${Date.now()}`,
        transformation: [{ width: 1600, height: 500, crop: 'fill', gravity: 'auto', quality: 'auto' }]
      });

      await bannerModel.create({
        title: `Banner ${i}`,
        image_url: result.secure_url,
        link_url: '',
        order: i - 1,
        status: BannerStatus.ACTIVE
      });

      console.log(`Đã tạo banner ${i}: ${result.secure_url}`);
    }

    console.log('Seed banner hoàn tất.');
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Lỗi khi seed banner:', error);
    process.exit(1);
  }
};

seedBanners();
