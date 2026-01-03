"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectDB = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const config_js_1 = __importDefault(require("../config/config.js"));
const connectDB = async () => {
    try {
        if (!config_js_1.default.MONGODB_URI) {
            throw new Error('MONGODB_URI is not defined');
        }
        // Kiểm tra nếu đã kết nối rồi thì không cần kết nối lại
        if (mongoose_1.default.connection.readyState === 1) {
            console.log('MongoDB đã được kết nối trước đó');
            return;
        }
        mongoose_1.default.set('strictQuery', false); // Thêm dòng này để tắt cảnh báo
        const conn = await mongoose_1.default.connect(config_js_1.default.MONGODB_URI, {
            serverSelectionTimeoutMS: 5000, // Timeout sau 5 giây thay vì mặc định
            socketTimeoutMS: 45000, // Timeout socket
            // Các options này phải đúng theo kiểu ConnectOptions của mongoose
        });
        console.log(`Kết nối thành công: ${conn.connection.host}`);
    }
    catch (error) {
        if (error instanceof Error) {
            console.error(`Error connecting to MongoDB: ${error.message}`);
        }
        else {
            console.error('Error connecting to MongoDB: Unknown error');
        }
        process.exit(1); // 1 means exist with failure, 0 means exist with success
    }
};
exports.connectDB = connectDB;
//# sourceMappingURL=db.js.map