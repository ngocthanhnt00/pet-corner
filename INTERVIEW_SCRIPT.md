# Script Phỏng Vấn - Hệ Thống Booking

## 🎯 Câu Hỏi Về Race Condition (QUAN TRỌNG NHẤT)

**Câu hỏi**: "Nếu 6-7 người cùng đặt khung giờ 6h, nhưng chỉ có 5 slot, bạn xử lý như nào?"

**Trả lời** (2 phút):

> "Dạ, đây là vấn đề race condition ạ. 
> 
> **Vấn đề**: Giả sử khung giờ 6h đã có 3 người đặt, còn 2 slot. Lúc này 6 người cùng vào đặt:
> - Cả 6 người đều check slot → đều thấy còn 2 slot → đều pass validation
> - Cả 6 người cùng submit → cùng tạo order thành công
> - Kết quả: 3 + 6 = 9 người, nhưng chỉ có 5 slot → vượt quá capacity
> 
> **Giải pháp**: Em xử lý bằng cách validate ở cả 2 tầng:
> 
> **Tầng 1 - Frontend**: Khi user chọn ngày, em gọi API check slot. Nếu không đủ slot thì disable khung giờ đó. Mục đích là để user biết sớm.
> 
> **Tầng 2 - Backend (quan trọng hơn)**: Trước khi tạo order, em validate lại slot availability. Em dùng MongoDB Transaction để đảm bảo tính nhất quán:
> - Start transaction
> - Count số booking hiện có trong slot đó (dùng `.session(session)` để đảm bảo trong transaction)
> - Check: `existingBookings + newBookings <= 5`
> - Nếu vượt → throw error, abort transaction
> - Nếu OK → create order, commit transaction
> 
> **Tại sao dùng Transaction**: Transaction đảm bảo isolation - khi em đang check slot trong transaction, các transaction khác không thấy được changes chưa commit. Như vậy đảm bảo không bao giờ vượt quá 5 slot.
> 
> **Kết quả**: 5 requests đầu cùng đặt → đều thành công. Request thứ 6 → fail với message rõ ràng. Database luôn consistent, không bao giờ có overbooking."

---

## 📋 Giới Thiệu Tổng Quan (30 giây)

**Câu hỏi**: "Bạn hãy giới thiệu về project booking này"

**Trả lời**:

> "Dạ, em đã xây dựng hệ thống đặt lịch spa cho thú cưng. Hệ thống có các tính năng chính:
> 
> - Cho phép đặt lịch cho nhiều thú cưng cùng lúc, tối đa 5 pets trong một booking
> - Quản lý slot theo thời gian thực, mỗi khung giờ có tối đa 5 slot
> - Hỗ trợ cả user đã đăng nhập và guest user không cần đăng nhập
> - Validate slot availability trước khi submit để tránh overbooking
> 
> Tech stack em dùng là React + TypeScript cho frontend, Node.js + MongoDB cho backend, và Redux để quản lý state."

---

## 🏗️ Kiến Trúc & Công Nghệ (1 phút)

**Câu hỏi**: "Bạn dùng công nghệ gì và tại sao?"

**Trả lời**:

> "Về frontend:
> - React + TypeScript: Type safety, dễ maintain
> - Redux Toolkit: Quản lý state phức tạp như form data, pet forms, selected dates
> - Ant Design: UI components có sẵn, đẹp và responsive
> - moment-timezone: Xử lý timezone Việt Nam chính xác
> 
> Về backend:
> - Node.js + Express: API RESTful
> - MongoDB: Lưu trữ orders, bookings, services
> - MongoDB Transactions: Đảm bảo data consistency khi nhiều user cùng đặt
> 
> Em chọn Redux vì state phức tạp, cần lưu form data, nhiều pet forms, và cần persistence qua localStorage. Em chọn MongoDB vì data structure linh hoạt, và có transaction support."

---

## ⚡ Tính Năng Nổi Bật

### Quản Lý Slot Động

**Trả lời** (1 phút):

> "Tính năng quản lý slot em thấy khá phức tạp. Logic như này:
> 
> - Mỗi khung giờ từ 8h đến 17h có tối đa 5 slot
> - Khi user chọn dịch vụ, em phải tính duration của service đó
> - Ví dụ service 90 phút bắt đầu lúc 9h → chiếm cả slot 9h và 10h
> - Em gọi API real-time khi user chọn ngày để lấy số slot còn lại
> - Filter slot dựa trên 3 điều kiện:
>   1. Nếu chọn hôm nay → chỉ hiện giờ > giờ hiện tại
>   2. Số slot còn lại từ API phải > 0
>   3. Phải đủ slot liên tiếp cho duration của service
> 
> Ví dụ: Service 90 phút cần 2 slot liên tiếp, nếu 9h còn 1 slot nhưng 10h hết slot → không cho chọn 9h."

---

## 🐛 Thách Thức Đã Giải Quyết

### Timezone Handling

**Trả lời** (30 giây):

> "Vấn đề là timezone. Frontend hiển thị giờ Việt Nam, nhưng backend lưu UTC.
> 
> Giải pháp:
> - Em dùng `moment-timezone` với timezone `Asia/Ho_Chi_Minh`
> - Khi gửi lên API: `moment(date).tz('Asia/Ho_Chi_Minh').utc().format()`
> - Khi nhận từ API: `moment.utc(date).tz('Asia/Ho_Chi_Minh')`
> - Đảm bảo `booking_date` trong database luôn đúng
> 
> Nếu không xử lý đúng, có thể bị lệch 7 tiếng, rất nguy hiểm."

### State Persistence

**Trả lời** (30 giây):

> "Vấn đề: User đang điền form, refresh page → mất hết dữ liệu
> 
> Giải pháp:
> - Lưu `formData` vào Redux và localStorage
> - Dates phải serialize: `moment → ISO string` khi lưu
> - Khi restore: `ISO string → moment` khi load
> - Em restore state khi component mount lần đầu
> - Debounce khi lưu để tránh spam localStorage"

---

## 💡 Câu Hỏi Thường Gặp

### "Bạn giải thích cách hệ thống hoạt động?"

**Trả lời** (1 phút):

> "Dạ, flow như này ạ:
> 
> 1. User vào trang booking, nhập thông tin khách hàng
> 2. Thêm thông tin thú cưng, chọn dịch vụ
> 3. Chọn ngày → em gọi API để lấy số slot còn lại
> 4. Chọn giờ → em filter chỉ hiện giờ còn slot
> 5. Submit → em validate lại ở backend
> 6. Nếu OK → tạo order, commit transaction
> 7. Nếu không đủ slot → return error, user chọn lại"

### "Tại sao bạn chọn Redux thay vì Context API?"

**Trả lời** (30 giây):

> "Em chọn Redux vì:
> - State phức tạp: form data, nhiều pet forms, selected dates
> - Cần persistence qua localStorage
> - Redux DevTools giúp debug dễ hơn
> - Redux Toolkit có sẵn patterns tốt như createSlice
> 
> Context API cũng được, nhưng với state phức tạp như này thì Redux phù hợp hơn."

### "Bạn test như thế nào?"

**Trả lời** (30 giây):

> "Em test bằng cách:
> - Manual test các flow chính: đặt 1 pet, nhiều pets, guest user, logged-in user
> - Test edge cases: đặt cùng lúc nhiều user, refresh page giữa chừng
> - Test validation: submit không đủ thông tin, chọn slot đã hết
> - Test timezone: đặt lịch ở các múi giờ khác nhau
> 
> Nếu có thời gian, em sẽ viết unit test cho các functions quan trọng như validate slot."

---

## ✅ Checklist Trước Khi Phỏng Vấn

- [ ] Đọc lại code, nhớ các functions quan trọng
- [ ] Chuẩn bị giải thích race condition (QUAN TRỌNG NHẤT)
- [ ] Chuẩn bị giải thích timezone handling
- [ ] Chuẩn bị ví dụ cụ thể (số liệu, timeline)
- [ ] Luyện nói trước gương hoặc với bạn
- [ ] Chuẩn bị câu hỏi để hỏi lại interviewer

---

## 🎤 Tips Khi Nói

1. **Nói chậm, rõ ràng** - Đừng nói quá nhanh
2. **Dùng ví dụ cụ thể** - "5 slot" thay vì "nhiều slot"
3. **Nhấn mạnh problem-solving** - Vấn đề → Giải pháp → Kết quả
4. **Thừa nhận những gì chưa biết** - "Em chưa gặp case này, nhưng em nghĩ có thể..."
5. **Sẵn sàng demo code** nếu được hỏi

---

**Good luck! 🍀**








