import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from '../database/db.js';
import paymentTypeModel from '../models/paymentType.model.js';

dotenv.config();

// _id của "Thanh toán khi nhận hàng" được cố định (khớp đúng chuỗi frontend đang hardcode
// so sánh ở payment.tsx: `selectedPayment === "67d67442aeb5082f01074c28"`). Nếu seed với _id
// tự sinh khác, so sánh đó sẽ luôn sai và COD sẽ bị coi là thanh toán online (VNPay).
const COD_ID = '67d67442aeb5082f01074c28';

const seedPaymentTypes = async () => {
  try {
    await connectDB();

    const existing = await paymentTypeModel.countDocuments();
    if (existing > 0) {
      console.log(`Đã có ${existing} phương thức thanh toán trong DB, bỏ qua seed.`);
      await mongoose.disconnect();
      process.exit(0);
    }

    await paymentTypeModel.create({
      _id: new mongoose.Types.ObjectId(COD_ID),
      payment_type_name: 'Thanh toán khi nhận hàng',
      description: 'Trả tiền mặt cho shipper khi nhận hàng (COD)'
    });

    await paymentTypeModel.create({
      payment_type_name: 'Thanh toán online qua VNPay',
      description: 'Thanh toán trực tuyến qua cổng VNPay'
    });

    console.log('Đã tạo 2 phương thức thanh toán mẫu.');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Lỗi khi seed payment type:', error);
    process.exit(1);
  }
};

seedPaymentTypes();
