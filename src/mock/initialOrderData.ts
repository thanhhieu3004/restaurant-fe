import type { Order, OrderDetail } from '../types/order';

export const initialOrders: Order[] = [
  {
    id: 1001,
    customerName: 'Anh Trần Minh Tuấn',
    customerPhone: '0988123456',
    restaurantId: 1, // Chi nhánh Hoàng Cầu
    floorId: 101,    // Tầng 1
    tableId: 1001,   // T1-01
    totalPrice: 627000,
    status: 'PENDING',
    createdAt: '2026-08-11T18:30:00Z',
    updatedAt: '2026-08-11T18:35:00Z',
  },
  {
    id: 1002,
    customerName: 'Chị Nguyễn Phương Thảo',
    customerPhone: '0912345678',
    restaurantId: 1, // Chi nhánh Hoàng Cầu
    floorId: 101,    // Tầng 1
    tableId: 1003,   // T1-03
    totalPrice: 872000,
    status: 'WAITING',
    createdAt: '2026-08-11T19:10:00Z',
    updatedAt: '2026-08-11T19:10:00Z',
  },
  {
    id: 1003,
    customerName: 'Anh Lê Quốc Hùng',
    customerPhone: '0905999888',
    restaurantId: 1, // Chi nhánh Hoàng Cầu
    floorId: 102,    // Tầng 2
    tableId: 1007,   // T2-01
    totalPrice: 423000,
    status: 'PENDING',
    createdAt: '2026-08-11T19:25:00Z',
    updatedAt: '2026-08-11T19:28:00Z',
  },
  {
    id: 1004,
    customerName: 'Đoàn Công ty FPT (VIP)',
    customerPhone: '0977666555',
    restaurantId: 1, // Chi nhánh Hoàng Cầu
    floorId: 103,    // Tầng 3 VIP
    tableId: 1011,   // VIP-01
    totalPrice: 1650000,
    status: 'PENDING',
    createdAt: '2026-08-11T19:40:00Z',
    updatedAt: '2026-08-11T19:42:00Z',
  },
  {
    id: 1005,
    customerName: 'Chị Phạm Thu Trang',
    customerPhone: '0933444111',
    restaurantId: 2, // Chi nhánh Phan Chu Trinh
    floorId: 201,    // Tầng 1
    tableId: 2001,   // PCT-101
    totalPrice: 553000,
    status: 'WAITING',
    createdAt: '2026-08-11T20:00:00Z',
    updatedAt: '2026-08-11T20:00:00Z',
  },
  {
    id: 1006,
    customerName: 'Anh Hoàng Văn Bảo',
    customerPhone: '0966222333',
    restaurantId: 1, // Chi nhánh Hoàng Cầu
    floorId: 101,    // Tầng 1
    tableId: 1004,   // T1-04
    totalPrice: 389000,
    status: 'COMPLETED',
    createdAt: '2026-08-11T17:15:00Z',
    updatedAt: '2026-08-11T18:20:00Z',
  },
  {
    id: 1007,
    customerName: 'Khách vãng lai (Takeaway)',
    customerPhone: '0911000111',
    restaurantId: 1, // Chi nhánh Hoàng Cầu
    floorId: 101,
    tableId: 1002,   // T1-02
    totalPrice: 244000,
    status: 'CANCELED',
    createdAt: '2026-08-11T16:00:00Z',
    updatedAt: '2026-08-11T16:10:00Z',
  },
];

export const initialOrderDetails: OrderDetail[] = [
  // Order 1001 (Anh Trần Minh Tuấn - T1-01) - 627,000 VND
  {
    orderId: 1001,
    foodId: 101,
    quantity: 1,
    foodName: 'Lẩu Thái Hải Sản Chua Cay VIP',
    currentPrice: 389000,
    status: 'COOKED',
  },
  {
    orderId: 1001,
    foodId: 202,
    quantity: 2,
    foodName: 'Khoai Tây Chiên Bơ Tỏi',
    currentPrice: 55000,
    status: 'COOKED',
  },
  {
    orderId: 1001,
    foodId: 501,
    quantity: 2,
    foodName: 'Trà Hoa Cúc Mật Ong Đá',
    currentPrice: 35000,
    status: 'COOKED',
  },
  {
    orderId: 1001,
    foodId: 601,
    quantity: 1,
    foodName: 'Chè Khúc Bạch Hạnh Nhân',
    currentPrice: 58000,
    status: 'COOKING',
  },

  // Order 1002 (Chị Nguyễn Phương Thảo - T1-03) - 872,000 VND
  {
    orderId: 1002,
    foodId: 102,
    quantity: 1,
    foodName: 'Lẩu Bò Nhúng Dấm Hà Nội',
    currentPrice: 349000,
    status: 'COOKING',
  },
  {
    orderId: 1002,
    foodId: 302,
    quantity: 2,
    foodName: 'Gà Hấp Lá Chanh Tây Bắc (Nửa con)',
    currentPrice: 165000,
    status: 'COOKING',
  },
  {
    orderId: 1002,
    foodId: 201,
    quantity: 1,
    foodName: 'Salad Hoàng Gia Sốt Chanh Leo',
    currentPrice: 79000,
    status: 'COOKED',
  },
  {
    orderId: 1002,
    foodId: 502,
    quantity: 4,
    foodName: 'Bia Heineken Silver (Chai)',
    currentPrice: 28000,
    status: 'COOKED',
  },

  // Order 1003 (Anh Lê Quốc Hùng - T2-01) - 423,000 VND
  {
    orderId: 1003,
    foodId: 103,
    quantity: 2,
    foodName: 'Bò Mỹ Sốt Tiêu Đen Nướng Bơ',
    currentPrice: 189000,
    status: 'COOKED',
  },
  {
    orderId: 1003,
    foodId: 503,
    quantity: 1,
    foodName: 'Nước Ép Dưa Hấu Tươi',
    currentPrice: 45000,
    status: 'COOKED',
  },

  // Order 1004 (Đoàn Công ty FPT - VIP-01) - 1,650,000 VND
  {
    orderId: 1004,
    foodId: 101,
    quantity: 2,
    foodName: 'Lẩu Thái Hải Sản Chua Cay VIP',
    currentPrice: 389000,
    status: 'COOKED',
  },
  {
    orderId: 1004,
    foodId: 303,
    quantity: 3,
    foodName: 'Mực Trứng Nướng Sa Tế Cốt Dừa',
    currentPrice: 179000,
    status: 'COOKING',
  },
  {
    orderId: 1004,
    foodId: 203,
    quantity: 2,
    foodName: 'Gỏi Tôm Thịt Ngó Sen Phụ Phụng',
    currentPrice: 119000,
    status: 'COOKED',
  },
  {
    orderId: 1004,
    foodId: 502,
    quantity: 3,
    foodName: 'Bia Heineken Silver (Chai)',
    currentPrice: 32000,
    status: 'COOKED',
  },

  // Order 1005 (Chị Phạm Thu Trang - PCT-101) - 553,000 VND
  {
    orderId: 1005,
    foodId: 102,
    quantity: 1,
    foodName: 'Lẩu Bò Nhúng Dấm Hà Nội',
    currentPrice: 349000,
    status: 'COOKING',
  },
  {
    orderId: 1005,
    foodId: 301,
    quantity: 1,
    foodName: 'Bò Ba Chỉ Mỹ Cuộn Nấm Kim Châm',
    currentPrice: 139000,
    status: 'COOKING',
  },
  {
    orderId: 1005,
    foodId: 402,
    quantity: 1,
    foodName: 'Set Nấm Thiên Nhiên Cao Cấp',
    currentPrice: 65000,
    status: 'COOKING',
  },

  // Order 1006 (Completed)
  {
    orderId: 1006,
    foodId: 101,
    quantity: 1,
    foodName: 'Lẩu Thái Hải Sản Chua Cay VIP',
    currentPrice: 389000,
    status: 'COOKED',
  },

  // Order 1007 (Canceled)
  {
    orderId: 1007,
    foodId: 103,
    quantity: 1,
    foodName: 'Bò Mỹ Sốt Tiêu Đen Nướng Bơ',
    currentPrice: 189000,
    status: 'CANCELED',
  },
  {
    orderId: 1007,
    foodId: 202,
    quantity: 1,
    foodName: 'Khoai Tây Chiên Bơ Tỏi',
    currentPrice: 55000,
    status: 'CANCELED',
  },
];

// Mock FoodOrderEntity & FoodOrderDetailEntity based on backend-context.md
export const initialFoodOrders: import('../types/order').FoodOrder[] = [
  {
    id: 5001,
    status: 'WAITING',
    tableId: 1001,   // T1-01
    floorId: 101,    // Tầng 1
    restaurantId: 1, // Hoàng Cầu
    orderId: 1001,
    orderCreatedAt: '2026-08-11T18:30:00Z',
    createdAt: '2026-08-11T18:31:00Z',
    updatedAt: '2026-08-11T18:35:00Z',
  },
  {
    id: 5002,
    status: 'WAITING',
    tableId: 1003,   // T1-03
    floorId: 101,    // Tầng 1
    restaurantId: 1, // Hoàng Cầu
    orderId: 1002,
    orderCreatedAt: '2026-08-11T19:10:00Z',
    createdAt: '2026-08-11T19:11:00Z',
    updatedAt: '2026-08-11T19:11:00Z',
  },
  {
    id: 5003,
    status: 'WAITING',
    tableId: 1007,   // T2-01
    floorId: 102,    // Tầng 2
    restaurantId: 1, // Hoàng Cầu
    orderId: 1003,
    orderCreatedAt: '2026-08-11T19:25:00Z',
    createdAt: '2026-08-11T19:26:00Z',
    updatedAt: '2026-08-11T19:28:00Z',
  },
  {
    id: 5004,
    status: 'WAITING',
    tableId: 1011,   // VIP-01
    floorId: 103,    // Tầng 3 VIP
    restaurantId: 1, // Hoàng Cầu
    orderId: 1004,
    orderCreatedAt: '2026-08-11T19:40:00Z',
    createdAt: '2026-08-11T19:41:00Z',
    updatedAt: '2026-08-11T19:42:00Z',
  },
  {
    id: 5005,
    status: 'WAITING',
    tableId: 2001,   // PCT-101
    floorId: 201,    // Tầng 1
    restaurantId: 2, // Phan Chu Trinh
    orderId: 1005,
    orderCreatedAt: '2026-08-11T20:00:00Z',
    createdAt: '2026-08-11T20:01:00Z',
    updatedAt: '2026-08-11T20:01:00Z',
  },
  {
    id: 5006,
    status: 'COMPLETED',
    tableId: 1004,   // T1-04
    floorId: 101,
    restaurantId: 1,
    orderId: 1006,
    orderCreatedAt: '2026-08-11T17:15:00Z',
    createdAt: '2026-08-11T17:16:00Z',
    updatedAt: '2026-08-11T18:00:00Z',
  },
];

export const initialFoodOrderDetails: import('../types/order').FoodOrderDetail[] = [
  // FoodOrder 5001 (Bàn T1-01)
  {
    foodOrderId: 5001,
    foodId: 101,
    foodName: 'Lẩu Thái Hải Sản Chua Cay VIP',
    quantity: 1,
    price: 389000,
    status: 'COOKED',
  },
  {
    foodOrderId: 5001,
    foodId: 202,
    foodName: 'Khoai Tây Chiên Bơ Tỏi',
    quantity: 2,
    price: 55000,
    status: 'COOKED',
  },
  {
    foodOrderId: 5001,
    foodId: 601,
    foodName: 'Chè Khúc Bạch Hạnh Nhân',
    quantity: 1,
    price: 58000,
    status: 'WAITING',
  },

  // FoodOrder 5002 (Bàn T1-03)
  {
    foodOrderId: 5002,
    foodId: 102,
    foodName: 'Lẩu Bò Nhúng Dấm Hà Nội',
    quantity: 1,
    price: 349000,
    status: 'WAITING',
  },
  {
    foodOrderId: 5002,
    foodId: 302,
    foodName: 'Gà Hấp Lá Chanh Tây Bắc (Nửa con)',
    quantity: 2,
    price: 165000,
    status: 'WAITING',
  },
  {
    foodOrderId: 5002,
    foodId: 201,
    foodName: 'Salad Hoàng Gia Sốt Chanh Leo',
    quantity: 1,
    price: 79000,
    status: 'COOKED',
  },

  // FoodOrder 5003 (Bàn T2-01)
  {
    foodOrderId: 5003,
    foodId: 103,
    foodName: 'Bò Mỹ Sốt Tiêu Đen Nướng Bơ',
    quantity: 2,
    price: 189000,
    status: 'COOKED',
  },

  // FoodOrder 5004 (Bàn VIP-01)
  {
    foodOrderId: 5004,
    foodId: 101,
    foodName: 'Lẩu Thái Hải Sản Chua Cay VIP',
    quantity: 2,
    price: 389000,
    status: 'COOKED',
  },
  {
    foodOrderId: 5004,
    foodId: 303,
    foodName: 'Mực Trứng Nướng Sa Tế Cốt Dừa',
    quantity: 3,
    price: 179000,
    status: 'WAITING',
  },
  {
    foodOrderId: 5004,
    foodId: 203,
    foodName: 'Gỏi Tôm Thịt Ngó Sen Phụ Phụng',
    quantity: 2,
    price: 119000,
    status: 'COOKED',
  },

  // FoodOrder 5005 (Bàn PCT-101)
  {
    foodOrderId: 5005,
    foodId: 102,
    foodName: 'Lẩu Bò Nhúng Dấm Hà Nội',
    quantity: 1,
    price: 349000,
    status: 'WAITING',
  },
  {
    foodOrderId: 5005,
    foodId: 301,
    foodName: 'Bò Ba Chỉ Mỹ Cuộn Nấm Kim Châm',
    quantity: 1,
    price: 139000,
    status: 'WAITING',
  },
  {
    foodOrderId: 5005,
    foodId: 402,
    foodName: 'Set Nấm Thiên Nhiên Cao Cấp',
    quantity: 1,
    price: 65000,
    status: 'WAITING',
  },

  // FoodOrder 5006 (Completed)
  {
    foodOrderId: 5006,
    foodId: 101,
    foodName: 'Lẩu Thái Hải Sản Chua Cay VIP',
    quantity: 1,
    price: 389000,
    status: 'COOKED',
  },
];

