import type { Reservation } from '../types/reservation';

const now = new Date();
const todayFormatted = now.toISOString().split('T')[0];

export const initialReservations: Reservation[] = [
  {
    id: 5001,
    customerName: 'Trần Văn Minh',
    customerPhone: '0912 345 678',
    restaurantId: 1, // Hoàng Cầu
    floorId: 101,    // Tầng 1
    tableId: 1005,   // T1-05 (sức chứa 8)
    checkin: `${todayFormatted}T19:00:00.000Z`,
    numberOfGuests: 6,
    note: 'Đặt tiệc sinh nhật gia đình, yêu cầu chuẩn bị bóng bay và ghế trẻ em',
    status: 'CONFIRMED',
    employeeId: 'EMP-001',
    createdAt: '2026-02-10T10:00:00.000Z',
    updatedAt: '2026-02-10T10:00:00.000Z',
  },
  {
    id: 5002,
    customerName: 'Nguyễn Thị Hồng',
    customerPhone: '0988 765 432',
    restaurantId: 1, // Hoàng Cầu
    floorId: 102,    // Tầng 2
    tableId: 1009,   // T2-03 (sức chứa 6)
    checkin: `${todayFormatted}T18:30:00.000Z`,
    numberOfGuests: 4,
    note: 'Thích ngồi bàn cạnh cửa sổ view nhìn ra hồ Hoàng Cầu',
    status: 'CONFIRMED',
    employeeId: 'EMP-003',
    createdAt: '2026-02-11T08:15:00.000Z',
    updatedAt: '2026-02-11T08:15:00.000Z',
  },
  {
    id: 5003,
    customerName: 'Phạm Quốc Bảo',
    customerPhone: '0903 112 233',
    restaurantId: 1, // Hoàng Cầu
    floorId: 103,    // Tầng 3 VIP
    tableId: 1011,   // VIP-01 (sức chứa 12)
    checkin: `${todayFormatted}T12:00:00.000Z`,
    numberOfGuests: 10,
    note: 'Tiệc tiếp đối tác kinh doanh, phục vụ sẵn vang đỏ và menu Hải Sản',
    status: 'CHECKED_IN',
    employeeId: 'EMP-002',
    createdAt: '2026-02-09T14:20:00.000Z',
    updatedAt: '2026-02-11T12:05:00.000Z',
  },
  {
    id: 5004,
    customerName: 'Lê Hoàng Anh',
    customerPhone: '0977 445 566',
    restaurantId: 2, // Phan Chu Trinh
    floorId: 201,    // Tầng 1
    tableId: 2001,   // PCT-101 (sức chứa 4)
    checkin: `${todayFormatted}T20:00:00.000Z`,
    numberOfGuests: 2,
    note: 'Kỷ niệm 2 năm ngày cưới, chuẩn bị nến thơm',
    status: 'CONFIRMED',
    employeeId: 'EMP-005',
    createdAt: '2026-02-11T09:30:00.000Z',
    updatedAt: '2026-02-11T09:30:00.000Z',
  },
  {
    id: 5005,
    customerName: 'Đặng Mai Phương',
    customerPhone: '0936 888 999',
    restaurantId: 1, // Hoàng Cầu
    floorId: 101,    // Tầng 1
    tableId: 1001,   // T1-01 (sức chứa 4)
    checkin: `${todayFormatted}T11:30:00.000Z`,
    numberOfGuests: 3,
    note: 'Khách hủy lịch đột xuất do chuyển công tác',
    status: 'CANCELLED',
    employeeId: 'EMP-001',
    createdAt: '2026-02-08T16:00:00.000Z',
    updatedAt: '2026-02-11T10:00:00.000Z',
  },
  {
    id: 5006,
    customerName: 'Bùi Đức Trọng',
    customerPhone: '0945 222 111',
    restaurantId: 3, // Nguyễn Văn Cừ
    floorId: 301,    // Tầng 1
    tableId: 3001,   // NVC-101 (sức chứa 4)
    checkin: `${todayFormatted}T19:30:00.000Z`,
    numberOfGuests: 4,
    note: 'Hội đồng hương họp mặt cuối tuần',
    status: 'CONFIRMED',
    employeeId: 'EMP-008',
    createdAt: '2026-02-11T11:00:00.000Z',
    updatedAt: '2026-02-11T11:00:00.000Z',
  },
];
