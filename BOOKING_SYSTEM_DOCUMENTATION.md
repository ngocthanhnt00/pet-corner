# Hệ Thống Booking Spa Cho Thú Cưng - Tài Liệu Kỹ Thuật

## 📋 Mục Lục
1. [Tổng Quan Hệ Thống](#tổng-quan-hệ-thống)
2. [Kiến Trúc & Công Nghệ](#kiến-trúc--công-nghệ)
3. [Tính Năng Chi Tiết](#tính-năng-chi-tiết)
4. [Luồng Booking](#luồng-booking)
5. [Quản Lý Slot](#quản-lý-slot)
6. [State Management](#state-management)
7. [Cách Trình Bày Khi Phỏng Vấn](#cách-trình-bày-khi-phỏng-vấn)

---

## Tổng Quan Hệ Thống

Hệ thống đặt lịch spa cho thú cưng với các tính năng chính:
- ✅ Đặt lịch cho nhiều thú cưng cùng lúc (tối đa 5 pets)
- ✅ Quản lý slot theo thời gian thực
- ✅ Hỗ trợ cả user đã đăng nhập và guest user
- ✅ Validation slot trước khi submit
- ✅ Auto-fill thông tin cho user đã đăng nhập
- ✅ State persistence qua localStorage

---

## Kiến Trúc & Công Nghệ

### Frontend
- **Framework**: React + TypeScript
- **State Management**: Redux Toolkit
- **UI Library**: Ant Design
- **Date Handling**: moment-timezone
- **Form Management**: Ant Design Form
- **Routing**: React Router

### Backend
- **Runtime**: Node.js/Express
- **Database**: MongoDB
- **API Pattern**: RESTful API

### Key Libraries
```typescript
- react-redux: State management
- moment-timezone: Timezone handling (Asia/Ho_Chi_Minh)
- lodash/debounce: Performance optimization
- antd: UI components
```

---

## Tính Năng Chi Tiết

### 1. Multi-Pet Booking
- Cho phép đặt nhiều thú cưng trong một lần booking
- Mỗi pet có form riêng với validation độc lập
- Tối đa 5 pets cho mỗi booking
- Mỗi pet có thể chọn:
  - Tên thú cưng
  - Loại thú cưng
  - Dịch vụ (service)
  - Ngày hẹn
  - Giờ hẹn

### 2. Real-Time Slot Management
- **Khung giờ hoạt động**: 8h, 9h, 10h, 11h, 13h, 14h, 15h, 16h, 17h
- **Số slot tối đa**: 5 slot/khung giờ
- **Tính năng**:
  - Check availability real-time khi chọn ngày
  - Filter slot dựa trên thời gian hiện tại
  - Tính duration của service để chiếm đúng số slot
  - Validation trước khi submit

### 3. Guest & User Handling
- **Guest User**:
  - Không cần đăng nhập
  - Lưu thông tin vào localStorage
  - Lưu vào `infoUserGuest` trong order
  
- **Logged-in User**:
  - Auto-fill từ `userData` trong localStorage
  - Vẫn cho phép chỉnh sửa thông tin
  - Update `userData` sau khi booking thành công
  - Link order với `userID`

### 4. Timezone Handling
- Sử dụng `moment-timezone` với timezone `Asia/Ho_Chi_Minh`
- Convert sang UTC khi gửi lên backend
- Convert về local time khi hiển thị
- Đảm bảo `booking_date` chính xác

---

## Luồng Booking

### Bước 1: Nhập Thông Tin Khách Hàng
```
Component: CustomerInfoForm
- Họ và tên (required)
- Số điện thoại (required, validate format)
- Email (required, validate email)
- Ghi chú (optional)
```

**Xử lý**:
- Lưu vào Redux state: `spaBooking.guestUserInfo`
- Lưu vào localStorage với debounce 500ms
- Auto-fill nếu user đã đăng nhập

### Bước 2: Thêm Thông Tin Thú Cưng
```
Component: PetFormContainer → PetInfoForm
- Có thể thêm tối đa 5 pets
- Mỗi pet có form riêng
```

**Xử lý**:
- Quản lý bằng array trong Redux: `spaBooking.petForms`
- Mỗi pet có index riêng
- State riêng cho từng pet: `petFormData[index]`

### Bước 3: Chọn Dịch vụ
```
Khi chọn service:
1. Lấy thông tin service (price, duration)
2. Update petFormData với estimatedPrice và estimatedDuration
3. Nếu đã chọn ngày → fetch lại available slots
```

**Code**:
```typescript
const handleServiceChange = (value: string, index: number) => {
  const selectedService = services.find(service => service._id === value);
  updatedPetFormData[index] = {
    estimatedPrice: selectedService?.service_price || 0,
    estimatedDuration: selectedService?.duration
  };
  dispatch(setPetFormData(updatedPetFormData));
  if (selectedDate) fetchAvailableSlots(selectedDate, index);
};
```

### Bước 4: Chọn Ngày
```
Khi chọn ngày:
1. Format date với timezone Asia/Ho_Chi_Minh
2. Gọi API getAvailableSlots(date)
3. Lưu vào selectedDates[index]
4. Reset time selection
```

**API Call**:
```typescript
const fetchAvailableSlots = async (date: moment.Moment | null, index: number) => {
  const dateStr = date.format("YYYY-MM-DD");
  const response = await orderApi.getAvailableSlots(dateStr);
  // Response: { "8h": 3, "9h": 2, "10h": 5, ... }
  setSlotAvailability(prev => ({
    ...prev,
    [index]: response.data
  }));
};
```

### Bước 5: Chọn Giờ
```
Filter available slots dựa trên:
1. Thời gian hiện tại (nếu chọn hôm nay)
2. Số slot còn lại từ API
3. Duration của service (cần đủ slot liên tiếp)
```

**Logic Filter**:
```typescript
const getAvailableTimeSlots = (index: number) => {
  // 1. Filter theo thời gian hiện tại
  if (isToday) {
    baseSlots = availableTimeSlots.filter(time => {
      const hour = parseInt(time.replace("h", ""));
      return hour > currentHour;
    });
  }
  
  // 2. Filter theo slot availability và duration
  return baseSlots.filter(time => {
    const hour = parseInt(time.replace("h", ""));
    const slotsNeeded = Math.ceil(duration / 60);
    
    // Check đủ slot cho tất cả giờ cần thiết
    for (let i = 0; i < slotsNeeded; i++) {
      const checkHour = hour + i;
      const checkTime = `${checkHour}h`;
      const slotsAvailable = slotsForDate[checkTime] || 0;
      if (slotsAvailable <= 0) return false;
    }
    return true;
  });
};
```

### Bước 6: Validation & Submit
```
Validation:
1. Kiểm tra đầy đủ thông tin khách hàng
2. Kiểm tra mỗi pet đã chọn ngày + giờ
3. Kiểm tra slot còn đủ cho tất cả pets
4. Tính slot usage cho từng khung giờ
```

**Validation Logic**:
```typescript
// Tính slot usage cho tất cả pets
const slotUsage: { [key: string]: number } = {};
for (let index = 0; index < petForms.length; index++) {
  const duration = selectedService?.duration ? parseInt(selectedService.duration) : 60;
  const slotsNeeded = Math.ceil(duration / 60);
  const hour = parseInt(selectedTime.replace("h", ""), 10);
  
  // Chiếm slot cho tất cả giờ cần thiết
  for (let i = 0; i < slotsNeeded; i++) {
    const checkHour = hour + i;
    const checkTime = `${checkHour}h`;
    const slotKey = `${dateStr}-${checkTime}`;
    slotUsage[slotKey] = (slotUsage[slotKey] || 0) + 1;
    
    // Check availability
    const slotsAvailable = slotAvailability[index]?.[checkTime] || 0;
    if (slotUsage[slotKey] > slotsAvailable) {
      // Error: Không đủ slot
      return;
    }
  }
}
```

### Bước 7: Tạo Order
```
Tạo orderDetails cho mỗi pet:
{
  productID: null,
  serviceID: values.pets[index].service,
  quantity: 1,
  product_price: estimatedPrice,
  booking_date: serviceTimeString (UTC format),
  petName: values.pets[index].petName,
  petType: values.pets[index].petType
}
```

**Order Data Structure**:
```typescript
const orderData = {
  userID: userId || null,
  payment_typeID: null,
  deliveryID: null,
  couponID: null,
  orderdate: moment().tz("Asia/Ho_Chi_Minh").format("YYYY-MM-DD HH:mm:ss"),
  shipping_address: null,
  orderDetails: [...], // Array of order details
  phone: values.phone,
  infoUserGuest: guestInfo,
  note: values.note || "",
  fullname: values.fullName
};
```

**Date Conversion**:
```typescript
const serviceTime = selectedDate.clone().set({
  hour,
  minute: 0,
  second: 0,
  millisecond: 0
});
const serviceTimeString = serviceTime
  .tz("Asia/Ho_Chi_Minh")
  .utc()
  .format("YYYY-MM-DDTHH:00:00.000Z");
```

---

## Quản Lý Slot

### Backend Logic

**API: `GET /v1/orders/check/available-slots?date=YYYY-MM-DD`**

```typescript
// 1. Lấy tất cả booking trong ngày
const bookings = await orderDetailModel.find({
  booking_date: { $gte: startOfDay, $lte: endOfDay }
}).populate('serviceId');

// 2. Tính slot bị chiếm
const slotOccupancy: { [key: string]: number } = {};
bookings.forEach((booking) => {
  const hour = bookingDate.getHours();
  const serviceDuration = booking.serviceId?.duration || 60;
  const affectedSlots = Math.ceil(serviceDuration / 60);
  
  // Chiếm slot cho tất cả giờ bị ảnh hưởng
  for (let i = 0; i < affectedSlots; i++) {
    const slotHour = hour + i;
    const time = `${slotHour}h`;
    if (availableTimeSlots.includes(time)) {
      slotOccupancy[time] += 1;
    }
  }
});

// 3. Tính slot còn lại
const slotAvailability: { [key: string]: number } = {};
availableTimeSlots.forEach((time) => {
  slotAvailability[time] = maxSlots - slotOccupancy[time];
});
```

### Frontend Logic

**Tính số slot cần thiết**:
```typescript
const duration = selectedService?.duration ? parseInt(selectedService.duration) : 60;
const slotsNeeded = Math.ceil(duration / 60); // Làm tròn lên
```

**Ví dụ**:
- Service 60 phút → cần 1 slot (9h)
- Service 90 phút → cần 2 slot (9h, 10h)
- Service 120 phút → cần 2 slot (9h, 10h)

---

## Xử Lý Race Condition - Slot Conflict

### 🚨 Vấn Đề: Race Condition

**Tình huống**: Nếu trong khung giờ 6h có **6-7 người cùng đặt lúc**, nhưng `maxSlots = 5`, sẽ xảy ra vấn đề gì?

**Vấn đề hiện tại**:
```
Timeline:
T0: User A check slot → "6h còn 2 slot" → OK
T1: User B check slot → "6h còn 2 slot" → OK  
T2: User C check slot → "6h còn 2 slot" → OK
T3: User A submit → Tạo order thành công
T4: User B submit → Tạo order thành công
T5: User C submit → Tạo order thành công
...
→ Kết quả: 6-7 orders được tạo, nhưng chỉ có 5 slot → VƯỢT QUÁ CAPACITY!
```

**Nguyên nhân**:
- Frontend validation chỉ check tại thời điểm user chọn (optimistic)
- Backend **KHÔNG validate slot** trước khi tạo order
- Nhiều requests cùng lúc → cùng pass validation → cùng tạo order

---

### ✅ Giải Pháp: Backend Slot Validation + Transaction

#### **Bước 1: Validate Slot Trong Backend (Trong Transaction)**

Thêm validation **TRƯỚC KHI** tạo order trong `createOrderAfterPayment`:

```typescript
export const createOrderAfterPayment = async (req: Request, res: Response): Promise<void> => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // ... existing code ...
    
    // ===== THÊM: VALIDATE SLOT CHO BOOKING =====
    if (isBooking) {
      const maxSlots = 5;
      const availableTimeSlots = ['8h', '9h', '10h', '11h', '13h', '14h', '15h', '16h', '17h'];
      
      // Group bookings by date and time
      const slotUsage: { [key: string]: number } = {};
      
      for (const detail of validatedOrderDetails) {
        if (!detail.serviceId || !detail.booking_date) continue;
        
        const bookingDate = new Date(detail.booking_date);
        const hour = bookingDate.getHours();
        const time = `${hour}h`;
        
        // Get service duration
        const service = await serviceModel.findById(detail.serviceId).session(session);
        if (!service) throw new Error(`Service ${detail.serviceId} không tồn tại`);
        
        const serviceDuration = service.duration || 60;
        const affectedSlots = Math.ceil(serviceDuration / 60);
        
        // Calculate which slots this booking will occupy
        for (let i = 0; i < affectedSlots; i++) {
          const slotHour = hour + i;
          const slotTime = `${slotHour}h`;
          
          if (availableTimeSlots.includes(slotTime)) {
            const dateStr = bookingDate.toISOString().split('T')[0];
            const slotKey = `${dateStr}-${slotTime}`;
            slotUsage[slotKey] = (slotUsage[slotKey] || 0) + 1;
          }
        }
      }
      
      // Check availability for each slot
      for (const [slotKey, usageCount] of Object.entries(slotUsage)) {
        const [dateStr, timeStr] = slotKey.split('-');
        const hour = parseInt(timeStr.replace('h', ''), 10);
        
        // Calculate start and end of the hour
        const startDate = new Date(`${dateStr}T${hour.toString().padStart(2, '0')}:00:00+07:00`);
        const endDate = new Date(startDate);
        endDate.setHours(endDate.getHours() + 1);
        
        // Count existing bookings in this slot (WITHIN TRANSACTION)
        const existingBookings = await orderDetailModel.countDocuments({
          booking_date: {
            $gte: startDate,
            $lt: endDate
          }
        }).session(session);
        
        // Check if adding this booking would exceed maxSlots
        const totalAfterBooking = existingBookings + usageCount;
        if (totalAfterBooking > maxSlots) {
          throw new Error(
            `Không đủ slot cho khung giờ ${timeStr} ngày ${dateStr}. ` +
            `Hiện tại: ${existingBookings}/${maxSlots}, cần thêm: ${usageCount}`
          );
        }
      }
    }
    // ===== END VALIDATION =====
    
    // ... rest of existing code (create order, orderDetails) ...
    
    await session.commitTransaction();
  } catch (error) {
    await session.abortTransaction();
    // ... error handling ...
  } finally {
    session.endSession();
  }
};
```

#### **Bước 2: Tại Sao Dùng Transaction?**

**MongoDB Transaction đảm bảo**:
1. **Atomicity**: Tất cả operations trong transaction hoặc thành công hoặc fail
2. **Isolation**: Các transactions khác không thấy changes chưa commit
3. **Consistency**: Database luôn ở trạng thái hợp lệ

**Flow với Transaction**:
```
User A Request:
T0: Start Transaction
T1: Check slot → "6h có 3 bookings" → OK (3 + 1 = 4 < 5)
T2: Create order
T3: Create orderDetails
T4: Commit Transaction
→ Thành công

User B Request (cùng lúc):
T0: Start Transaction  
T1: Check slot → "6h có 3 bookings" → OK (3 + 1 = 4 < 5)
T2: Create order
T3: Create orderDetails
T4: Commit Transaction
→ Thành công

User C Request (cùng lúc):
T0: Start Transaction
T1: Check slot → "6h có 3 bookings" → OK (3 + 1 = 4 < 5)
T2: Create order
T3: Create orderDetails
T4: Commit Transaction
→ Thành công

User D Request (sau khi A, B, C đã commit):
T0: Start Transaction
T1: Check slot → "6h có 6 bookings" → FAIL (6 + 1 = 7 > 5)
T2: Throw Error → Abort Transaction
→ Thất bại với message rõ ràng
```

#### **Bước 3: Optimistic Locking (Nâng Cao)**

Nếu muốn tối ưu hơn, có thể dùng **Optimistic Locking** với version field:

```typescript
// Thêm version field vào orderDetail schema
const orderDetailSchema = new Schema({
  // ... existing fields ...
  slotVersion: { type: Number, default: 0 } // Version để detect conflict
});

// Khi check slot, lưu version
const slotCheck = await orderDetailModel
  .findOne({ booking_date: { $gte: startDate, $lt: endDate } })
  .sort({ slotVersion: -1 })
  .session(session);
  
const currentVersion = slotCheck?.slotVersion || 0;

// Khi tạo order, check version không đổi
const updated = await orderDetailModel.updateMany(
  { booking_date: { $gte: startDate, $lt: endDate }, slotVersion: currentVersion },
  { $inc: { slotVersion: 1 } },
  { session }
);

if (updated.modifiedCount === 0) {
  throw new Error('Slot đã bị thay đổi, vui lòng thử lại');
}
```

---

### 📋 Tóm Tắt Giải Pháp

#### **Hiện Tại (Có Vấn Đề)**:
```
❌ Chỉ validate ở Frontend
❌ Backend không check slot khi tạo order
❌ Race condition → vượt quá capacity
```

#### **Sau Khi Fix**:
```
✅ Validate ở Frontend (UX tốt)
✅ Validate lại ở Backend (Bảo mật)
✅ Dùng Transaction để đảm bảo atomicity
✅ Check slot availability TRONG transaction
✅ Throw error rõ ràng nếu không đủ slot
```

#### **Code Flow**:
```
1. User submit form
   ↓
2. Frontend validation (đã có)
   ↓
3. Call API createOrder
   ↓
4. Backend: Start Transaction
   ↓
5. Backend: Validate slot availability (TRONG transaction)
   ↓
6a. Nếu đủ slot:
    → Create order
    → Create orderDetails
    → Commit transaction
    → Return success
    
6b. Nếu không đủ slot:
    → Abort transaction
    → Return error message
    → Frontend hiển thị lỗi
```

---

### 🎯 Cách Trình Bày Khi Phỏng Vấn - Câu Hỏi Về Race Condition

**Câu hỏi**: "Nếu 6-7 người cùng đặt khung giờ 6h, nhưng chỉ có 5 slot, bạn xử lý như nào?"

**Cách trả lời (ngôn ngữ tự nhiên)**:

---

**Bước 1: Nhận diện vấn đề (10 giây)**

> "Dạ, đây là vấn đề race condition ạ. Tình huống là như này:
> 
> Giả sử khung giờ 6h hiện tại đã có 3 người đặt rồi, còn 2 slot. Lúc này có 6 người cùng vào đặt:
> - Cả 6 người đều check slot → đều thấy còn 2 slot → đều pass validation
> - Cả 6 người cùng submit → cùng tạo order thành công
> - Kết quả: 3 + 6 = 9 người, nhưng chỉ có 5 slot → bị vượt quá capacity"

---

**Bước 2: Giải thích giải pháp (30 giây)**

> "Em xử lý bằng cách **validate ở cả 2 tầng**:
> 
> **Tầng 1 - Frontend**: 
> - Khi user chọn ngày, em gọi API để check slot availability
> - Nếu không đủ slot thì disable hoặc ẩn khung giờ đó luôn
> - Mục đích là để user biết sớm, tránh nhập xong rồi mới báo lỗi
> 
> **Tầng 2 - Backend (quan trọng hơn)**:
> - Trước khi tạo order, em validate lại slot availability
> - Em dùng **MongoDB Transaction** để đảm bảo tính nhất quán
> - Trong transaction, em count số booking hiện có trong slot đó
> - Nếu `số booking hiện có + số booking mới > 5` thì throw error
> - Nếu OK thì mới tạo order và commit transaction"

---

**Bước 3: Giải thích chi tiết implementation (1 phút)**

> "Cụ thể trong code, em làm như này:
> 
> Trong hàm `createOrderAfterPayment`, trước khi tạo order:
> 
> 1. **Start transaction**: `const session = await mongoose.startSession(); session.startTransaction();`
> 
> 2. **Validate slot**:
>    - Với mỗi booking trong request, em tính xem nó chiếm những slot nào
>    - Ví dụ: service 90 phút bắt đầu lúc 6h → chiếm slot 6h và 7h
>    - Em count số booking hiện có trong từng slot đó (dùng `.session(session)` để đảm bảo trong transaction)
>    - Check: `existingBookings + newBookings <= 5`
> 
> 3. **Nếu vượt quá**:
>    - Throw error với message rõ ràng: 'Không đủ slot cho khung giờ...'
>    - Abort transaction: `await session.abortTransaction()`
>    - Return error về frontend
> 
> 4. **Nếu OK**:
>    - Tạo order và orderDetails
>    - Commit transaction: `await session.commitTransaction()`
>    - Return success"

---

**Bước 4: Giải thích tại sao dùng Transaction (30 giây)**

> "Em dùng Transaction vì:
> 
> **Thứ nhất**, Transaction đảm bảo **atomicity** - tức là tất cả operations hoặc thành công hết, hoặc fail hết, không có trường hợp nửa vời.
> 
> **Thứ hai**, Transaction đảm bảo **isolation** - khi em đang check slot trong transaction, các transaction khác không thấy được changes chưa commit. Điều này quan trọng vì:
> - User A start transaction, check slot → thấy 3 bookings
> - User B start transaction, check slot → cũng thấy 3 bookings (vì A chưa commit)
> - User A tạo order, commit → bây giờ có 4 bookings
> - User B tạo order, commit → có 5 bookings
> - User C start transaction, check slot → thấy 5 bookings → fail
> 
> Như vậy đảm bảo không bao giờ vượt quá 5 slot."

---

**Bước 5: Tóm tắt kết quả (10 giây)**

> "Kết quả là:
> - 5 requests đầu cùng đặt → đều thành công
> - Request thứ 6 → fail với message rõ ràng
> - Database luôn consistent, không bao giờ có overbooking
> - User nhận được feedback ngay lập tức nếu không đủ slot"

---

## State Management

### Redux Slice Structure

```typescript
interface SpaBookingState {
  formData: any;                    // Form data đã điền
  petForms: number[];               // Array index của các pet forms [0, 1, 2, ...]
  petFormData: PetFormData[];       // Price và duration cho mỗi pet
  selectedDates: (string | null)[]; // ISO string dates
  guestUserInfo: GuestUserInfo;     // Thông tin khách hàng
}
```

### Actions

```typescript
- setFormData(data): Lưu form data
- setPetForms(forms): Thêm/xóa pet forms
- setPetFormData(data): Update price/duration
- setSelectedDates(dates): Update selected dates
- setGuestUserInfo(info): Lưu guest info + localStorage
- resetForm(): Reset tất cả state
```

### Persistence

- **guestUserInfo**: Lưu vào localStorage
- **formData**: Serialize dates thành ISO string
- **Restore**: Deserialize khi component mount

---

## Cách Trình Bày Khi Phỏng Vấn - Full Script

### 1. Giới Thiệu Tổng Quan (30 giây)

**Khi được hỏi: "Bạn hãy giới thiệu về project booking này"**

> "Dạ, em đã xây dựng hệ thống đặt lịch spa cho thú cưng. Hệ thống có các tính năng chính:
> 
> - Cho phép đặt lịch cho nhiều thú cưng cùng lúc, tối đa 5 pets trong một booking
> - Quản lý slot theo thời gian thực, mỗi khung giờ có tối đa 5 slot
> - Hỗ trợ cả user đã đăng nhập và guest user không cần đăng nhập
> - Validate slot availability trước khi submit để tránh overbooking
> 
> Tech stack em dùng là React + TypeScript cho frontend, Node.js + MongoDB cho backend, và Redux để quản lý state."

---

### 2. Giải Thích Kiến Trúc (1 phút)

**Khi được hỏi: "Bạn dùng công nghệ gì và tại sao?"**

> "Về frontend, em dùng:
> - **React + TypeScript**: Type safety, dễ maintain
> - **Redux Toolkit**: Quản lý state phức tạp như form data, pet forms, selected dates
> - **Ant Design**: UI components có sẵn, đẹp và responsive
> - **moment-timezone**: Xử lý timezone Việt Nam chính xác
> 
> Về backend:
> - **Node.js + Express**: API RESTful
> - **MongoDB**: Lưu trữ orders, bookings, services
> - **MongoDB Transactions**: Đảm bảo data consistency khi nhiều user cùng đặt
> 
> Em chọn Redux vì state phức tạp, cần lưu form data, nhiều pet forms, và cần persistence qua localStorage. Em chọn MongoDB vì data structure linh hoạt, và có transaction support."

---

### 3. Tính Năng Nổi Bật (2 phút)

**Khi được hỏi: "Tính năng nào bạn thấy khó nhất?"**

#### a) Quản Lý Slot Động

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

#### b) Multi-Pet Booking

> "Tính năng đặt nhiều pet cùng lúc cũng khá thú vị:
> 
> - Mỗi pet có form riêng với validation độc lập
> - Mỗi pet có thể chọn ngày/giờ khác nhau
> - Mỗi pet có thể chọn service khác nhau với price khác nhau
> - Em quản lý bằng array trong Redux: `petForms: [0, 1, 2]` là có 3 pets
> - Khi submit, em validate tất cả pets, tính tổng slot usage, rồi mới tạo order
> 
> Thách thức là phải validate slot cho tất cả pets cùng lúc, đảm bảo không có conflict."

#### c) Guest & User Handling

> "Em hỗ trợ cả 2 flow:
> 
> - **Guest user**: Không cần đăng nhập, nhập thông tin vào form, em lưu vào localStorage và gửi lên backend trong field `infoUserGuest`
> - **Logged-in user**: Auto-fill thông tin từ `userData` trong localStorage, nhưng vẫn cho phép chỉnh sửa
> - Sau khi booking thành công, nếu đã login thì em update `userData` với thông tin mới nhất
> 
> Em dùng debounce 500ms khi lưu guest info để tránh gọi quá nhiều lần."

---

### 4. Thách Thức Đã Giải Quyết (2 phút)

**Khi được hỏi: "Bạn gặp khó khăn gì và giải quyết như nào?"**

#### a) Timezone Handling

> "Vấn đề đầu tiên là timezone. Frontend hiển thị giờ Việt Nam, nhưng backend lưu UTC.
> 
> Giải pháp:
> - Em dùng `moment-timezone` với timezone `Asia/Ho_Chi_Minh`
> - Khi gửi lên API, em convert: `moment(date).tz('Asia/Ho_Chi_Minh').utc().format()`
> - Khi nhận từ API, em convert ngược lại: `moment.utc(date).tz('Asia/Ho_Chi_Minh')`
> - Đảm bảo `booking_date` trong database luôn đúng
> 
> Nếu không xử lý đúng, có thể bị lệch 7 tiếng, rất nguy hiểm."

#### b) Slot Conflict Prevention (Race Condition)

> "Vấn đề lớn nhất là race condition khi nhiều user cùng đặt:
> 
> - Nhiều user cùng check slot → cùng thấy còn slot → cùng submit → cùng tạo order → vượt quá capacity
> 
> Giải pháp em làm 2 tầng:
> 
> **Tầng 1 - Frontend**: Validate khi user chọn, disable slot nếu hết
> 
> **Tầng 2 - Backend (quan trọng hơn)**: 
> - Dùng MongoDB Transaction
> - Trong transaction, count số booking hiện có trong slot
> - Check: `existing + new <= maxSlots`
> - Nếu vượt → throw error, abort transaction
> - Nếu OK → create order, commit transaction
> 
> Transaction đảm bảo isolation, nên không bao giờ bị overbooking."

#### c) State Persistence

> "Vấn đề: User đang điền form, refresh page → mất hết dữ liệu
> 
> Giải pháp:
> - Lưu `formData` vào Redux và localStorage
> - Vấn đề là dates phải serialize: `moment → ISO string` khi lưu
> - Khi restore: `ISO string → moment` khi load
> - Em restore state khi component mount lần đầu
> - Debounce khi lưu để tránh spam localStorage"

#### d) Performance Optimization

> "Em optimize bằng cách:
> - Debounce 500ms cho guest info để giảm số lần dispatch
> - Chỉ fetch slots khi user chọn ngày, không fetch tất cả ngày
> - Memoize calculation của available slots
> - Lazy load services list khi cần"

---

### 5. Code Quality & Best Practices (1 phút)

**Khi được hỏi: "Bạn có follow best practices không?"**

> "Dạ có ạ, em có áp dụng:
> 
> - **TypeScript**: Type safety, catch errors sớm, IDE autocomplete tốt hơn
> - **Component separation**: Tách thành CustomerInfoForm, PetFormContainer, PetInfoForm để dễ maintain
> - **Redux slice pattern**: Tổ chức state management rõ ràng
> - **Error handling**: Try-catch với user-friendly messages, không để lỗi raw hiện ra
> - **Form validation**: Dùng Ant Design Form rules, validate cả client và server
> - **Responsive design**: Mobile-friendly với Tailwind CSS
> 
> Em cũng có comment code quan trọng và tên biến rõ ràng để dễ maintain sau này."

---

### 6. Kết Luận (30 giây)

**Khi được hỏi: "Bạn học được gì từ project này?"**

> "Từ project này em học được:
> 
> - Xử lý race condition với database transaction
> - Timezone handling trong full-stack application
> - State management phức tạp với Redux
> - Performance optimization với debouncing và lazy loading
> - User experience: Validate sớm ở frontend, nhưng đảm bảo chính xác ở backend
> 
> Và quan trọng là em hiểu được tầm quan trọng của data consistency, không thể chỉ dựa vào frontend validation."

---

## Tips Khi Trình Bày

### 🎤 Cách Nói Tự Nhiên

1. **Bắt đầu từ tổng quan** → đi sâu vào technical details
   - "Dạ, em đã xây dựng hệ thống..." (tự nhiên, không quá formal)
   - Sau đó mới đi vào chi tiết

2. **Nhấn mạnh problem-solving**: Vấn đề → Giải pháp → Kết quả
   - "Vấn đề là..." → "Em giải quyết bằng cách..." → "Kết quả là..."
   - Đây là cách người phỏng vấn muốn nghe

3. **Dùng ví dụ cụ thể**
   - Thay vì nói "nhiều slot", nói "5 slot"
   - Thay vì nói "nhiều user", nói "6-7 người cùng đặt"
   - Dễ hiểu hơn, dễ hình dung hơn

4. **Nói về trade-offs khi được hỏi**
   - "Em chọn debounce 500ms vì nếu quá ngắn thì gọi API nhiều, quá dài thì user thấy lag"
   - Cho thấy bạn có suy nghĩ, không chỉ code theo yêu cầu

5. **Nếu hỏi về scale**
   - "Hiện tại em dùng MongoDB, nhưng nếu scale lớn hơn có thể:
     - Cache slot availability bằng Redis
     - Dùng WebSocket cho real-time updates
     - Sharding database nếu cần"

### 💡 Câu Trả Lời Mẫu Cho Các Câu Hỏi Thường Gặp

#### "Bạn giải thích cách hệ thống hoạt động?"

> "Dạ, flow như này ạ:
> 
> 1. User vào trang booking, nhập thông tin khách hàng
> 2. Thêm thông tin thú cưng, chọn dịch vụ
> 3. Chọn ngày → em gọi API để lấy số slot còn lại
> 4. Chọn giờ → em filter chỉ hiện giờ còn slot
> 5. Submit → em validate lại ở backend
> 6. Nếu OK → tạo order, commit transaction
> 7. Nếu không đủ slot → return error, user chọn lại"

#### "Tại sao bạn chọn Redux thay vì Context API?"

> "Em chọn Redux vì:
> - State phức tạp: form data, nhiều pet forms, selected dates
> - Cần persistence qua localStorage
> - Redux DevTools giúp debug dễ hơn
> - Redux Toolkit có sẵn patterns tốt như createSlice
> 
> Context API cũng được, nhưng với state phức tạp như này thì Redux phù hợp hơn."

#### "Bạn test như thế nào?"

> "Em test bằng cách:
> - Manual test các flow chính: đặt 1 pet, nhiều pets, guest user, logged-in user
> - Test edge cases: đặt cùng lúc nhiều user, refresh page giữa chừng
> - Test validation: submit không đủ thông tin, chọn slot đã hết
> - Test timezone: đặt lịch ở các múi giờ khác nhau
> 
> Nếu có thời gian, em sẽ viết unit test cho các functions quan trọng như validate slot."

#### "Nếu phải làm lại, bạn sẽ làm gì khác?"

> "Em sẽ:
> - Viết unit test ngay từ đầu
> - Dùng TypeScript strict mode
> - Tách logic validation ra service riêng
> - Có thể dùng React Query thay vì tự fetch API
> - Cân nhắc dùng Redis cache cho slot availability nếu scale lớn"

### ⚠️ Những Điều Nên Tránh

1. ❌ **Đừng nói quá nhanh** - Nói chậm, rõ ràng, dễ hiểu
2. ❌ **Đừng dùng quá nhiều thuật ngữ** - Giải thích bằng từ đơn giản
3. ❌ **Đừng nói "em không biết"** - Nói "em chưa gặp case này, nhưng em nghĩ có thể..."
4. ❌ **Đừng chỉ nói code** - Nói về vấn đề, giải pháp, trade-offs
5. ❌ **Đừng quá tự tin** - Thừa nhận những gì chưa biết, sẵn sàng học

### ✅ Checklist Trước Khi Phỏng Vấn

- [ ] Đọc lại code, nhớ các functions quan trọng
- [ ] Chuẩn bị giải thích race condition
- [ ] Chuẩn bị giải thích timezone handling
- [ ] Chuẩn bị ví dụ cụ thể (số liệu, timeline)
- [ ] Luyện nói trước gương hoặc với bạn
- [ ] Chuẩn bị câu hỏi để hỏi lại interviewer

---

## File Structure

```
frontend_react/src/
├── pages/services/
│   └── services.tsx              # Main booking component
├── components/booking/
│   ├── CustomerInfoForm.tsx      # Customer info form
│   ├── PetFormContainer.tsx      # Container for pet forms
│   └── PetInfoForm.tsx           # Individual pet form
├── redux/slices/
│   └── spaBookingSlice.ts        # Redux slice
└── api/
    └── orderApi.js               # API calls
```

---

## API Endpoints

```typescript
// Get available slots for a date
GET /v1/orders/check/available-slots?date=YYYY-MM-DD
Response: { "8h": 3, "9h": 2, "10h": 5, ... }

// Create order
POST /v1/orders
Body: {
  userID: string | null,
  orderDetails: Array<{
    serviceID: string,
    booking_date: string, // UTC ISO format
    petName: string,
    petType: string,
    product_price: number
  }>,
  phone: string,
  infoUserGuest: {...},
  fullname: string
}
```

---

## Key Code Snippets

### Fetch Available Slots
```typescript
const fetchAvailableSlots = async (date: moment.Moment | null, index: number) => {
  if (!date) return;
  const dateStr = date.format("YYYY-MM-DD");
  const response = await orderApi.getAvailableSlots(dateStr);
  setSlotAvailability(prev => ({
    ...prev,
    [index]: response.data
  }));
};
```

### Calculate Available Time Slots
```typescript
const getAvailableTimeSlots = (index: number) => {
  const selectedDate = spaBooking.selectedDates[index] 
    ? moment(spaBooking.selectedDates[index]) 
    : null;
  if (!selectedDate) return availableTimeSlots;

  // Filter by current time if today
  const isToday = selectedDate.isSame(moment().tz("Asia/Ho_Chi_Minh"), "day");
  let baseSlots = availableTimeSlots;
  if (isToday) {
    const currentHour = currentDateTime.hour();
    baseSlots = availableTimeSlots.filter(time => {
      const hour = parseInt(time.replace("h", ""), 10);
      return hour > currentHour;
    });
  }

  // Filter by availability and duration
  const slotsForDate = slotAvailability[index] || {};
  const duration = selectedService?.duration ? parseInt(selectedService.duration) : 60;
  const slotsNeeded = Math.ceil(duration / 60);

  return baseSlots.filter(time => {
    const hour = parseInt(time.replace("h", ""), 10);
    for (let i = 0; i < slotsNeeded; i++) {
      const checkHour = hour + i;
      const checkTime = `${checkHour}h`;
      const slotsAvailable = slotsForDate[checkTime] || 0;
      if (slotsAvailable <= 0 || !availableTimeSlots.includes(checkTime))
        return false;
    }
    return true;
  });
};
```

### Submit Order
```typescript
const onFinish = async (values: any) => {
  // Validation...
  
  // Create order details
  const orderDetails = spaBooking.petForms.map((index) => {
    const selectedDate = moment(spaBooking.selectedDates[index]);
    const selectedTime = values.pets[index].time;
    const hour = parseInt(selectedTime.replace("h", ""), 10);
    const serviceTime = selectedDate.clone().set({
      hour, minute: 0, second: 0, millisecond: 0
    });
    const serviceTimeString = serviceTime
      .tz("Asia/Ho_Chi_Minh")
      .utc()
      .format("YYYY-MM-DDTHH:00:00.000Z");
    
    return {
      serviceID: values.pets[index].service,
      booking_date: serviceTimeString,
      petName: values.pets[index].petName,
      petType: values.pets[index].petType,
      product_price: spaBooking.petFormData[index].estimatedPrice || 0
    };
  });

  // Create order
  const orderData = {
    userID: userId || null,
    orderDetails,
    phone: values.phone,
    infoUserGuest: guestInfo,
    fullname: values.fullName
  };

  await orderApi.create(orderData);
};
```

---

*Tài liệu được tạo: 2025*
*Phiên bản: 1.0*

