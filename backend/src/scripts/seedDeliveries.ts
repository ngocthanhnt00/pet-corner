import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from '../database/db.js';
import deliveryModel from '../models/delivery.model.js';
import { DeliveryStatus } from '../enums/delivery.enum.js';

dotenv.config();

const seedDeliveries = async () => {
  try {
    await connectDB();

    const existing = await deliveryModel.countDocuments();
    if (existing > 0) {
      console.log(`Đã có ${existing} phương thức vận chuyển trong DB, bỏ qua seed.`);
      await mongoose.disconnect();
      process.exit(0);
    }

    const inOneWeek = new Date();
    inOneWeek.setDate(inOneWeek.getDate() + 7);

    const deliveries = [
      {
        delivery_name: 'Giao hàng tiêu chuẩn',
        description: 'Giao trong 2-3 ngày',
        delivery_fee: 20000,
        estimated_delivery_time: inOneWeek,
        status: DeliveryStatus.PENDING
      },
      {
        delivery_name: 'Giao hàng nhanh',
        description: 'Giao trong 24h',
        delivery_fee: 35000,
        estimated_delivery_time: inOneWeek,
        status: DeliveryStatus.PENDING
      },
      {
        delivery_name: 'Miễn phí vận chuyển',
        description: 'Áp dụng cho đơn hàng từ 200.000đ',
        delivery_fee: 0,
        estimated_delivery_time: inOneWeek,
        status: DeliveryStatus.PENDING
      }
    ];

    await deliveryModel.insertMany(deliveries);
    console.log(`Đã tạo ${deliveries.length} phương thức vận chuyển mẫu.`);

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Lỗi khi seed delivery:', error);
    process.exit(1);
  }
};

seedDeliveries();
