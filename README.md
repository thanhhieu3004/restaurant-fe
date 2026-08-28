# 🍽️ Hệ Thống Quản Lý Nhà Hàng (Restaurant Management System)

Hệ thống quản lý nhà hàng toàn diện, hiện đại tích hợp các phân hệ: **Quản trị (Admin Dashboard)**, **Màn hình hiển thị bếp (Kitchen KDS)** và **Cổng tự đặt món qua mã QR dành cho Khách hàng (Customer QR Portal)**.

---

## 🔑 Tài Khoản Đăng Nhập Hệ Thống

Hệ thống hỗ trợ **3 Vai trò chính (Roles)** với tài khoản & mật khẩu mặc định như sau:

| Vai Trò (Role) | Tên Đăng Nhập (Username) | Mật Khẩu (Password) | Quyền Hạn & Chức Năng Chính |
| :--- | :--- | :--- | :--- |
| **ADMIN** | `admin` | `admin` | **Toàn quyền hệ thống**: Quản lý chi nhánh, tầng bàn, thực đơn món ăn, gói combo, khách hàng, nhân viên, doanh thu & hóa đơn. |
| **WAITER** | `waiter` | `waiter` | **Nhân viên Phục vụ**: Xem sơ đồ tầng bàn, mở bàn, ghi order trực tiếp tại bàn, theo dõi trạng thái món ăn & lịch đặt bàn khách. |
| **KITCHEN** | `kitchen` | `kitchen` | **Bộ phận Bếp (KDS)**: Tiếp nhận phiếu gọi món thời gian thực từ POS/QR, chuyển trạng thái chế biến (*Chờ nấu ➔ Đang nấu ➔ Sẵn sàng*)

---

## 📱 Hướng Dẫn Quét Mã QR Code & Đặt Món Tại Bàn

### Bước 1: Lấy Mã QR Code của Bàn (Dành cho Nhân viên / Quản lý)
1. Đăng nhập hệ thống với tài khoản **`admin`** hoặc **`waiter`**.
2. Truy cập mục **Quản lý Nhà hàng** ➔ Chọn tầng/bàn muốn tạo mã QR.
3. Nhấp chọn biểu tượng **QR Code** tại bàn tương ứng để mở xem thẻ mã QR bàn (Ví dụ: `http://localhost:3000/customer/table/TABLE-1-1`).
4. Nhân viên có thể sao chép đường dẫn trực tiếp, tải file ảnh PNG hoặc in thẻ QR để dán tại bàn.

### Bước 2: Quét Mã & Xem Thực Đơn (Dành cho Khách hàng)
1. Khách hàng sử dụng Camera điện thoại hoặc ứng dụng quét mã QR (Zalo, Camera iPhone/Android...) quét mã QR trên bàn.
2. Trình duyệt tự động mở trang thực đơn điện tử dành riêng cho bàn đó: `http://localhost:3000/customer/table/<MÃ_BÀN>`.
3. Giao diện cổng khách hàng (`Customer QR Portal`) tự động nhận diện đúng số bàn và thông tin vị trí bàn.

### Bước 3: Chọn Món & Gửi Yêu Cầu Đặt Món
1. **Duyệt Thực Đơn**: Khách hàng xem danh sách món ăn, hình ảnh, đơn giá, hoặc chọn xem các gói Combo ưu đãi.
2. **Chọn Số Lượng & Ghi Chú**: Nhấp chọn món, tăng/giảm số lượng và điền ghi chú cá nhân (ví dụ: *ít cay, không hành, ít đá...*).
3. **Kiểm Tra Giỏ Hàng**: Nhấp vào biểu tượng giỏ hàng ở góc màn hình để kiểm tra danh sách món đã chọn và tổng tiền.
4. **Gửi Đơn Đặt Món**: Nhấp nút **"Gửi order xuống bếp"**. Đơn hàng sẽ được nhân viên xác nhận

### Bước 4: Theo Dõi Tiến Độ Chế Biến
* Trên thiết bị của khách hàng, màn hình theo dõi đơn (*Order Tracker*) sẽ cập nhật trạng thái chế biến thời gian thực: **Chờ chế biến ➔ Đang nấu ➔ Đã hoàn thành / Đã phục vụ**.

---

## 🌟 Tính Năng Chính Của Hệ Thống

### 1. 🏬 Quản Lý Nhà Hàng & Sơ Đồ Bàn (Floor & Table Management)
* **Quản lý tầng & bàn**: Thiết lập không gian nhà hàng, vị trí bàn và sức chứa.
* **Trạng thái bàn thời gian thực**: Theo dõi trực quan trạng thái bàn (*Bàn trống, Đang phục vụ, Đã đặt trước*).
* **Mã QR Đặt Món tại bàn**: Tự động sinh mã QR Code động cho từng bàn.

### 2. 📋 Quản Lý Thực Đơn & Combo (Menu & Combo Management)
* **Danh mục & Món ăn**: Phân loại món (Khai vị, Món chính, Đồ uống...), cài đặt giá bán, hình ảnh và trạng thái phục vụ.
* **Gói Combo ưu đãi**: Kết hợp các món ăn tạo gói Combo hấp dẫn.

### 3. 🧾 Quản Lý Đơn Hàng & POS (Order Management)
* **Tạo đơn linh hoạt**: Hỗ trợ Waiter ghi đơn tại bàn hoặc nhận đơn tự động qua QR Code từ Khách hàng.
* **Theo dõi tiến độ chế biến**: Cập nhật trạng thái từng món ăn (*Mới ➔ Đang nấu ➔ Đã phục vụ*).
* **Xử lý bàn**: Tách bill, gộp bill, chuyển bàn linh hoạt.

### 4. 👨‍🍳 Màn Hình Bếp KDS (Kitchen Display System)
* **Đồng bộ tức thì**: Nhận phiếu order mới ngay khi khách/phục vụ nhấn gửi đơn.
* **Điều phối chế biến**: Cập nhật tiến độ theo từng công đoạn (*Chờ nấu ➔ Đang chế biến ➔ Đã sẵn sàng*).
* **In phiếu vé bếp**: Xem trước và in phiếu chế biến cho đầu bếp.

### 5. 💳 Thanh Toán & Hóa Đơn (Payment & Invoice)
* **Tính toán tự động**: Tổng tiền, mã giảm giá, thuế VAT và điểm tích lũy.
* **Phương thức thanh toán**: Tiền mặt, Chuyển khoản QR (VietQR/Bank), Thẻ ngân hàng.
* **Lịch sử hóa đơn**: Thống kê doanh thu và chi tiết giao dịch.

### 6. 📅 Đặt Bàn Trước (Reservation System)
* Tiếp nhận thông tin khách đặt trước (họ tên, SĐT, số lượng khách, giờ đến) và quản lý gán bàn.

### 7. 👥 Tích Điểm Thành Viên (Customer Loyalty)
* Quản lý thông tin khách hàng, phân hạng (*Đồng, Bạc, Vàng, Kim Cương*) và quy đổi điểm thưởng trực tiếp vào hóa đơn.

---

## 🛠️ Công Nghệ Sử Dụng (Tech Stack)

* **Frontend**: React 19, TypeScript, Vite, React Router v7
* **Styling & UI**: Tailwind CSS v4, Lucide React Icons
* **Backend Proxy & Server**: Node.js, Express v5, tsx, esbuild
* **Mã QR Code**: `qrcode.react`

---

## 📁 Cấu Trúc Thư Mục (Project Structure)

```text
├── api/                    # API Server Entry Points
├── public/                 # Tài nguyên tĩnh & Uploads
├── src/
│   ├── assets/             # Hình ảnh & Đồ họa SVG
│   ├── components/         # Các Thành phần Giao diện theo Chức năng
│   │   ├── Auth/           # Đăng nhập, Phân quyền & Kiểm tra Token
│   │   ├── Customer/       # Quản lý Khách hàng & Tích điểm
│   │   ├── CustomerLayout/ # Giao diện quét QR Đặt món cho Khách hàng
│   │   ├── Header/         # Thanh Điều hướng phía trên (Header Navigation)
│   │   ├── Kitchen/        # Giao diện Màn hình Bếp (Kitchen KDS)
│   │   ├── Layout/         # Khung Layout Admin & Public Customer
│   │   ├── Menu/           # Quản lý Danh mục, Món ăn & Gói Combo
│   │   ├── Order/          # Quản lý Đơn hàng & Thanh toán tại bàn
│   │   ├── Payment/        # Quản lý Hóa đơn & Giao dịch thanh toán
│   │   ├── Reservation/    # Quản lý Đặt bàn trước
│   │   ├── Restaurant/     # Quản lý Sơ đồ Nhà hàng, Tầng, Bàn & Mã QR
│   │   ├── Sidebar/        # Thanh Điều hướng bên hông (Sidebar)
│   │   └── Staff/          # Quản lý Nhân viên & Ma trận Phân quyền RBAC
│   ├── config/             # Cấu hình Menu & Navigation
│   ├── context/            # React Context quản lý Trạng thái Toàn cục (Global State)
│   ├── mock/               # Dữ liệu Giả lập Khởi tạo (Initial Mock Data)
│   ├── services/           # Các Dịch vụ Gọi API (REST API Clients)
│   ├── types/              # Khai báo Kiểu Dữ liệu TypeScript
│   ├── utils/              # Tiện ích Trợ giúp (RBAC, Cart Storage, Filters)
│   ├── App.tsx             # Định tuyến Chính của Ứng dụng (App Router)
│   ├── main.tsx            # Điểm khởi chạy Frontend (Vite Entry Point)
│   └── index.css           # Thẻ CSS Toàn cục & Cấu hình Tailwind CSS
├── server.ts               # Backend Express Server & Vite Middleware
├── metadata.json           # Thông tin Metadata của Ứng dụng
└── package.json            # Quản lý Dependencies & Scripts khởi chạy
```

---

## 🚀 Hướng Dẫn Cài Đặt & Khởi Chạy

### Yêu cầu hệ thống:
* **Node.js**: phiên bản `>= 18.x`
* **npm**: phiên bản `>= 9.x`

### Các bước thực hiện:

1. **Cài đặt thư viện (Dependencies)**:
   ```bash
   npm install
   ```

2. **Khởi chạy ứng dụng (Development Mode)**:
   ```bash
   npm run dev
   ```
   Ứng dụng sẽ chạy tại địa chỉ: `http://localhost:3000`

3. **Biên dịch bản Production**:
   ```bash
   npm run build
   ```

4. **Khởi chạy bản Production**:
   ```bash
   npm start
   ```
