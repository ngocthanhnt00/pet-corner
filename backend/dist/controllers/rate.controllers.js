"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.likeRating = exports.getRatingByUserId = exports.getRatingByProductId = exports.createRating = void 0;
/* eslint-disable @typescript-eslint/no-explicit-any */
const mongoose_1 = __importDefault(require("mongoose"));
const rating_model_js_1 = __importDefault(require("../models/rating.model.js"));
const orderdetail_model_js_1 = __importDefault(require("../models/orderdetail.model.js"));
const createRating = async (req, res) => {
    try {
        const { orderDetailId, content, score } = req.body;
        // Lấy userId từ middleware xác thực
        const userId = req.user?._id;
        // Kiểm tra đầu vào
        if (!content || !score || !userId || !orderDetailId) {
            res.status(400).json({ success: false, message: 'Thiếu thông tin trong yêu cầu' });
            return;
        }
        // Kiểm tra tính hợp lệ của productI
        // Kiểm tra tính hợp lệ của orderDetailId
        const orderDetail = await orderdetail_model_js_1.default.findById(orderDetailId);
        if (!orderDetail) {
            res.status(404).json({ success: false, message: 'Chi tiết đơn hàng không tồn tại' });
            return;
        }
        // Kiểm tra xem orderDetail đã được đánh giá chưa
        if (orderDetail.isRated) {
            res.status(400).json({ success: false, message: 'Sản phẩm này đã được đánh giá' });
            return;
        }
        // Tạo đánh giá mới
        const newRate = new rating_model_js_1.default({
            _id: orderDetailId,
            userId,
            orderDetailId,
            content,
            score
        });
        const savedRate = await newRate.save();
        // Cập nhật isRated trong orderDetail
        await orderdetail_model_js_1.default.updateOne({ _id: orderDetailId }, { $set: { isRated: true } });
        res.status(201).json({
            success: true,
            message: 'Tạo đánh giá thành công',
            data: savedRate
        });
    }
    catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        res.status(500).json({ error: 'Failed to create rating', details: errorMessage });
    }
};
exports.createRating = createRating;
const getRatingByProductId = async (req, res) => {
    try {
        const { id: productId } = req.params; // Lấy productId từ URL params
        // Kiểm tra tính hợp lệ của productId
        if (!productId || !mongoose_1.default.isValidObjectId(productId)) {
            res.status(400).json({ success: false, message: 'Invalid productId' });
            return;
        }
        // Tìm tất cả các orderDetail có productId này
        const orderDetails = await orderdetail_model_js_1.default.find({ productId: productId }).select('_id');
        if (!orderDetails || orderDetails.length === 0) {
            res.status(404).json({ success: false, message: 'No order details found for this product' });
            return;
        }
        // Lấy danh sách _id của orderDetail
        const orderDetailIds = orderDetails.map((detail) => detail._id);
        // Tìm tất cả các đánh giá có _id trùng với orderDetailIds
        const ratings = await rating_model_js_1.default.find({ _id: { $in: orderDetailIds } }).populate('userId', 'fullname avatar');
        if (!ratings || ratings.length === 0) {
            res.status(404).json({ success: false, message: 'No ratings found for this product' });
            return;
        }
        // Chuẩn bị dữ liệu trả về
        const ratingData = ratings.map((rating) => ({
            _id: rating._id,
            userId: rating.userId._id,
            userName: rating.userId.fullname,
            userAvatar: rating.userId.avatar,
            content: rating.content,
            score: rating.score,
            likes: rating.likes,
            likedBy: rating.likedBy || [],
            createdAt: rating.createdAt
        }));
        res.json({ success: true, data: ratingData });
    }
    catch (error) {
        console.error('Error fetching product ratings:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        res.status(500).json({ success: false, message: `Server error: ${errorMessage}` });
    }
};
exports.getRatingByProductId = getRatingByProductId;
const getRatingByUserId = async (req, res) => {
    try {
        const { id } = req.params;
        if (!id) {
            res.status(400).json({ success: false, message: 'Thiếu thông tin trong yêu cầu' });
            return;
        }
        const ratings = await rating_model_js_1.default
            .find({ userId: id })
            .populate({ path: 'userId', select: '-password' })
            .populate({ path: '_id' });
        res.status(200).json({
            success: true,
            message: 'Lấy danh sách đánh giá thành công',
            data: ratings
        });
    }
    catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        res.status(500).json({ error: 'Failed to get rating', details: errorMessage });
    }
};
exports.getRatingByUserId = getRatingByUserId;
const likeRating = async (req, res) => {
    try {
        const { id: ratingId } = req.params; // Lấy ratingId từ URL params
        const userId = req.user?._id; // Lấy userId từ middleware xác thực
        // Kiểm tra đầu vào
        if (!ratingId || !userId) {
            res.status(400).json({ success: false, message: 'Thiếu thông tin trong yêu cầu' });
            return;
        }
        // Kiểm tra tính hợp lệ của ratingId
        if (!mongoose_1.default.isValidObjectId(ratingId)) {
            res.status(400).json({ success: false, message: 'Invalid ratingId' });
            return;
        }
        // Tìm đánh giá theo ratingId
        const rating = await rating_model_js_1.default.findById(ratingId);
        if (!rating) {
            res.status(404).json({ success: false, message: 'Đánh giá không tồn tại' });
            return;
        }
        const userIdString = userId.toString(); // Chuyển userId thành string để so sánh
        // Kiểm tra xem người dùng đã like chưa dựa trên mảng likedBy
        const hasLiked = rating.likedBy?.includes(userIdString) || false;
        if (hasLiked) {
            // Nếu user đã like: giảm likes, xóa userId khỏi likedBy
            rating.likes = (rating.likes || 0) - 1;
            rating.likedBy = rating.likedBy.filter((id) => id !== userIdString);
        }
        else {
            // Nếu user chưa like: tăng likes, thêm userId vào likedBy
            rating.likes = (rating.likes || 0) + 1;
            rating.likedBy = rating.likedBy ? [...rating.likedBy, userIdString] : [userIdString];
        }
        // Cập nhật thời gian
        rating.updatedAt = new Date();
        // Lưu thay đổi
        const updatedRating = await rating.save();
        // Trả về phản hồi
        res.status(200).json({
            success: true,
            message: hasLiked ? 'Bỏ thích đánh giá thành công' : 'Thích đánh giá thành công',
            data: {
                ratingId: updatedRating._id,
                likes: updatedRating.likes,
                isLiked: !hasLiked, // Động: nếu đã like thì giờ là false, nếu chưa like thì giờ là true
                updatedAt: updatedRating.updatedAt
            }
        });
    }
    catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        res.status(500).json({ success: false, message: 'Lỗi server', details: errorMessage });
    }
};
exports.likeRating = likeRating;
//# sourceMappingURL=rate.controllers.js.map