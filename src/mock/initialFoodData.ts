import type { Category, Food, Combo, ComboDetail } from '../types/food';

export const initialCategories: Category[] = [
  {
    id: 1,
    name: 'Lẩu & Nướng',
    status: 'ACTIVE',
    createdAt: '2025-01-10T08:00:00Z',
    updatedAt: '2026-02-01T10:00:00Z',
  },
  {
    id: 2,
    name: 'Món Khai Vị',
    status: 'ACTIVE',
    createdAt: '2025-01-10T08:00:00Z',
    updatedAt: '2026-02-01T10:00:00Z',
  },
  {
    id: 3,
    name: 'Món Chính Đặc Sản',
    status: 'ACTIVE',
    createdAt: '2025-01-10T08:00:00Z',
    updatedAt: '2026-02-01T10:00:00Z',
  },
  {
    id: 4,
    name: 'Món Phụ & Rau Nấm',
    status: 'ACTIVE',
    createdAt: '2025-01-12T09:00:00Z',
    updatedAt: '2026-02-01T10:00:00Z',
  },
  {
    id: 5,
    name: 'Đồ Uống & Bia',
    status: 'ACTIVE',
    createdAt: '2025-01-15T08:30:00Z',
    updatedAt: '2026-02-01T10:00:00Z',
  },
  {
    id: 6,
    name: 'Tráng Miệng',
    status: 'ACTIVE',
    createdAt: '2025-01-15T08:30:00Z',
    updatedAt: '2026-02-01T10:00:00Z',
  },
  {
    id: 7,
    name: 'Thực Đơn Mùa Hè (Tạm dừng)',
    status: 'INACTIVE',
    createdAt: '2025-05-01T08:00:00Z',
    updatedAt: '2025-09-01T10:00:00Z',
  },
];

export const initialFoods: Food[] = [
  // Lẩu & Nướng (categoryId: 1)
  {
    id: 101,
    name: 'Lẩu Thái Hải Sản Chua Cay VIP',
    price: 389000,
    url: 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=600&q=80',
    categoryId: 1,
    status: 'AVAILABLE',
    createdAt: '2025-01-10T08:00:00Z',
    updatedAt: '2026-02-01T10:00:00Z',
  },
  {
    id: 102,
    name: 'Lẩu Bò Nhúng Dấm Hà Nội',
    price: 349000,
    url: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=600&q=80',
    categoryId: 1,
    status: 'AVAILABLE',
    createdAt: '2025-01-10T08:00:00Z',
    updatedAt: '2026-02-01T10:00:00Z',
  },
  {
    id: 103,
    name: 'Bò Mỹ Sốt Tiêu Đen Nướng Bơ',
    price: 189000,
    url: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80',
    categoryId: 1,
    status: 'AVAILABLE',
    createdAt: '2025-01-11T08:00:00Z',
    updatedAt: '2026-02-01T10:00:00Z',
  },
  {
    id: 104,
    name: 'Nầm Lợn Nướng Sốt Chanh Dây',
    price: 159000,
    url: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=600&q=80',
    categoryId: 1,
    status: 'OUT_OF_STOCK',
    createdAt: '2025-01-11T08:00:00Z',
    updatedAt: '2026-02-10T14:20:00Z',
  },

  // Món Khai Vị (categoryId: 2)
  {
    id: 201,
    name: 'Salad Hoàng Gia Sốt Chanh Leo',
    price: 79000,
    url: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80',
    categoryId: 2,
    status: 'AVAILABLE',
    createdAt: '2025-01-10T08:00:00Z',
    updatedAt: '2026-02-01T10:00:00Z',
  },
  {
    id: 202,
    name: 'Khoai Tây Chiên Bơ Tỏi',
    price: 55000,
    url: 'https://images.unsplash.com/photo-1576107232684-1279f3908594?auto=format&fit=crop&w=600&q=80',
    categoryId: 2,
    status: 'AVAILABLE',
    createdAt: '2025-01-10T08:00:00Z',
    updatedAt: '2026-02-01T10:00:00Z',
  },
  {
    id: 203,
    name: 'Gỏi Tôm Thịt Ngó Sen Phụ Phụng',
    price: 119000,
    url: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80',
    categoryId: 2,
    status: 'AVAILABLE',
    createdAt: '2025-01-12T08:00:00Z',
    updatedAt: '2026-02-01T10:00:00Z',
  },

  // Món Chính Đặc Sản (categoryId: 3)
  {
    id: 301,
    name: 'Bò Ba Chỉ Mỹ Cuộn Nấm Kim Châm',
    price: 139000,
    url: 'https://images.unsplash.com/photo-1588168333986-5078d3ae3976?auto=format&fit=crop&w=600&q=80',
    categoryId: 3,
    status: 'AVAILABLE',
    createdAt: '2025-01-10T08:00:00Z',
    updatedAt: '2026-02-01T10:00:00Z',
  },
  {
    id: 302,
    name: 'Gà Hấp Lá Chanh Tây Bắc (Nửa con)',
    price: 165000,
    url: 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&w=600&q=80',
    categoryId: 3,
    status: 'AVAILABLE',
    createdAt: '2025-01-10T08:00:00Z',
    updatedAt: '2026-02-01T10:00:00Z',
  },
  {
    id: 303,
    name: 'Mực Trứng Nướng Sa Tế Cốt Dừa',
    price: 179000,
    url: 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=600&q=80',
    categoryId: 3,
    status: 'AVAILABLE',
    createdAt: '2025-01-14T08:00:00Z',
    updatedAt: '2026-02-01T10:00:00Z',
  },

  // Món Phụ & Rau Nấm (categoryId: 4)
  {
    id: 401,
    name: 'Đĩa Rau Lẩu Tổng Hợp Tươi',
    price: 49000,
    url: 'https://images.unsplash.com/photo-1518843875459-f738682238a6?auto=format&fit=crop&w=600&q=80',
    categoryId: 4,
    status: 'AVAILABLE',
    createdAt: '2025-01-10T08:00:00Z',
    updatedAt: '2026-02-01T10:00:00Z',
  },
  {
    id: 402,
    name: 'Set Nấm Thiên Nhiên Cao Cấp',
    price: 69000,
    url: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=600&q=80',
    categoryId: 4,
    status: 'AVAILABLE',
    createdAt: '2025-01-10T08:00:00Z',
    updatedAt: '2026-02-01T10:00:00Z',
  },

  // Đồ Uống & Bia (categoryId: 5)
  {
    id: 501,
    name: 'Trà Hoa Cúc Mật Ong Đá',
    price: 35000,
    url: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=600&q=80',
    categoryId: 5,
    status: 'AVAILABLE',
    createdAt: '2025-01-10T08:00:00Z',
    updatedAt: '2026-02-01T10:00:00Z',
  },
  {
    id: 502,
    name: 'Bia Heineken Silver (Chai)',
    price: 28000,
    url: 'https://images.unsplash.com/photo-1608270586620-248524c67de9?auto=format&fit=crop&w=600&q=80',
    categoryId: 5,
    status: 'AVAILABLE',
    createdAt: '2025-01-10T08:00:00Z',
    updatedAt: '2026-02-01T10:00:00Z',
  },
  {
    id: 503,
    name: 'Nước Ép Dưa Hấu Tươi',
    price: 42000,
    url: 'https://images.unsplash.com/photo-1589733955941-5eeaf752f6dd?auto=format&fit=crop&w=600&q=80',
    categoryId: 5,
    status: 'AVAILABLE',
    createdAt: '2025-01-15T08:00:00Z',
    updatedAt: '2026-02-01T10:00:00Z',
  },

  // Tráng Miệng (categoryId: 6)
  {
    id: 601,
    name: 'Chè Khúc Bạch Hạnh Nhân',
    price: 39000,
    url: 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=600&q=80',
    categoryId: 6,
    status: 'AVAILABLE',
    createdAt: '2025-01-15T08:30:00Z',
    updatedAt: '2026-02-01T10:00:00Z',
  },
];

export const initialCombos: Combo[] = [
  {
    id: 1,
    name: 'Combo Uyên Ương (2 Người)',
    status: 'ACTIVE',
    createdAt: '2025-01-15T09:00:00Z',
    updatedAt: '2026-02-01T11:00:00Z',
  },
  {
    id: 2,
    name: 'Combo Lẩu Thái Hải Sản Sum Vầy (4-6 Người)',
    status: 'ACTIVE',
    createdAt: '2025-01-16T09:00:00Z',
    updatedAt: '2026-02-01T11:00:00Z',
  },
  {
    id: 3,
    name: 'Combo Tiệc Nướng Bò Mỹ VIP (3-4 Người)',
    status: 'ACTIVE',
    createdAt: '2025-01-20T10:00:00Z',
    updatedAt: '2026-02-01T11:00:00Z',
  },
  {
    id: 4,
    name: 'Combo Tiết Kiệm Sinh Viên (Tạm ẩn)',
    status: 'INACTIVE',
    createdAt: '2025-02-01T08:00:00Z',
    updatedAt: '2025-08-01T10:00:00Z',
  },
];

export const initialComboDetails: ComboDetail[] = [
  // Combo 1: Uyên Ương (2 người)
  { comboId: 1, foodId: 102, createdAt: '2025-01-15T09:00:00Z' }, // Lẩu Bò Nhúng Dấm
  { comboId: 1, foodId: 201, createdAt: '2025-01-15T09:00:00Z' }, // Salad
  { comboId: 1, foodId: 301, createdAt: '2025-01-15T09:00:00Z' }, // Bò ba chỉ cuộn nấm
  { comboId: 1, foodId: 401, createdAt: '2025-01-15T09:00:00Z' }, // Rau lẩu
  { comboId: 1, foodId: 501, createdAt: '2025-01-15T09:00:00Z' }, // Trà cúc mật ong

  // Combo 2: Lẩu Thái Hải Sản Sum Vầy (4-6 người)
  { comboId: 2, foodId: 101, createdAt: '2025-01-16T09:00:00Z' }, // Lẩu Thái VIP
  { comboId: 2, foodId: 203, createdAt: '2025-01-16T09:00:00Z' }, // Gỏi Tôm Thịt
  { comboId: 2, foodId: 301, createdAt: '2025-01-16T09:00:00Z' }, // Bò cuộn nấm
  { comboId: 2, foodId: 303, createdAt: '2025-01-16T09:00:00Z' }, // Mực Trứng Nướng
  { comboId: 2, foodId: 401, createdAt: '2025-01-16T09:00:00Z' }, // Rau lẩu
  { comboId: 2, foodId: 402, createdAt: '2025-01-16T09:00:00Z' }, // Set Nấm
  { comboId: 2, foodId: 601, createdAt: '2025-01-16T09:00:00Z' }, // Chè Khúc Bạch

  // Combo 3: Tiệc Nướng Bò Mỹ VIP
  { comboId: 3, foodId: 103, createdAt: '2025-01-20T10:00:00Z' }, // Bò Mỹ Sốt Tiêu Đen
  { comboId: 3, foodId: 202, createdAt: '2025-01-20T10:00:00Z' }, // Khoai Tây Chiên
  { comboId: 3, foodId: 301, createdAt: '2025-01-20T10:00:00Z' }, // Bò ba chỉ cuộn nấm
  { comboId: 3, foodId: 302, createdAt: '2025-01-20T10:00:00Z' }, // Gà Hấp Lá Chanh
  { comboId: 3, foodId: 502, createdAt: '2025-01-20T10:00:00Z' }, // Bia Heineken
];
