export type KeycloakRole = 'ADMIN' | 'KITCHEN' | 'WAITER';

export type StaffShift = 
  | 'Sáng (06:00 - 14:00)' 
  | 'Chiều (14:00 - 22:00)' 
  | 'Tối (22:00 - 06:00)' 
  | 'Xoay ca';

export interface Staff {
  id: string; // Keycloak User UUID
  username: string; // Keycloak username
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  phone: string;
  role: KeycloakRole;
  additionalRoles?: string[];
  restaurantId: number;
  restaurantName: string;
  enabled: boolean; // Keycloak enabled status
  emailVerified: boolean;
  avatarUrl?: string;
  createdAt: string;
  lastLogin?: string;
  shift: StaffShift;
  keycloakRealm: string;
  keycloakGroups?: string[];
  notes?: string;
}

export interface KeycloakConfig {
  serverUrl: string;
  realm: string;
  clientId: string;
  clientSecret: string;
  autoSync: boolean;
  lastSyncAt?: string;
  connectionStatus: 'connected' | 'disconnected' | 'connecting' | 'error';
}

export interface StaffActivityLog {
  id: string;
  staffId: string;
  staffName: string;
  action: string;
  details: string;
  ipAddress: string;
  createdAt: string;
  status: 'SUCCESS' | 'WARNING' | 'FAILED';
}

export interface RolePermission {
  module: string;
  description: string;
  ADMIN: boolean;
  KITCHEN: boolean;
  WAITER: boolean;
}

export const ROLE_PERMISSIONS_MATRIX: RolePermission[] = [
  {
    module: 'Quản lý chuỗi nhà hàng & bàn ăn',
    description: 'Thêm/Sửa/Xóa cơ sở, tầng, bàn ăn và cấu hình sơ đồ nhà hàng',
    ADMIN: true,
    KITCHEN: false,
    WAITER: false,
  },
  {
    module: 'Quản lý thực đơn & Giá cả',
    description: 'Tạo món ăn, danh mục, giá bán và cấu hình combo món',
    ADMIN: true,
    KITCHEN: false,
    WAITER: false,
  },
  {
    module: 'Tạo & Quản lý đơn gọi món (POS)',
    description: 'Mở bàn, ghi nhận món ăn, chọn combo, chuyển bàn, gộp bàn',
    ADMIN: true,
    KITCHEN: false,
    WAITER: true,
  },
  {
    module: 'Điều phối bếp nấu (KDS)',
    description: 'Xem đơn món chờ nấu, cập nhật trạng thái Đang nấu / Hoàn thành',
    ADMIN: true,
    KITCHEN: true,
    WAITER: false,
  },
  {
    module: 'Thanh toán & In hóa đơn',
    description: 'Thu tiền, áp dụng giảm giá/điểm thưởng, in phiếu thanh toán',
    ADMIN: true,
    KITCHEN: false,
    WAITER: true,
  },
  {
    module: 'Quản lý lịch đặt bàn',
    description: 'Xác nhận lịch hẹn khách, xếp bàn trước, hủy/hoàn thành đặt bàn',
    ADMIN: true,
    KITCHEN: false,
    WAITER: true,
  },
  {
    module: 'Quản lý Khách hàng & Điểm thưởng',
    description: 'Xem danh sách khách hàng, cộng/trừ điểm tích lũy, nâng hạng VIP',
    ADMIN: true,
    KITCHEN: false,
    WAITER: true,
  },
  {
    module: 'Quản lý Nhân sự & Keycloak IAM',
    description: 'Thêm nhân viên mới, phân quyền Role Keycloak, khóa/mở tài khoản, reset mật khẩu',
    ADMIN: true,
    KITCHEN: false,
    WAITER: false,
  },
  {
    module: 'Báo cáo doanh thu & Thống kê',
    description: 'Xem tổng quan doanh thu, thống kê món bán chạy, hiệu suất ca trực',
    ADMIN: true,
    KITCHEN: false,
    WAITER: false,
  },
];

export const ROLE_META: Record<KeycloakRole, {
  label: string;
  description: string;
  badgeBg: string;
  textColor: string;
  borderColor: string;
  iconName: string;
}> = {
  ADMIN: {
    label: 'ADMIN - Quản trị viên',
    description: 'Toàn quyền quản lý hệ thống, nhân sự, thực đơn, doanh thu & cấu hình Keycloak.',
    badgeBg: 'bg-purple-100 text-purple-800 border-purple-200',
    textColor: 'text-purple-700',
    borderColor: 'border-purple-300',
    iconName: 'ShieldCheck',
  },
  KITCHEN: {
    label: 'KITCHEN - Màn hình Bếp (KDS)',
    description: 'Quyền xem danh sách đơn chờ nấu, xác nhận món đã chế biến xong & chế độ bếp.',
    badgeBg: 'bg-amber-100 text-amber-800 border-amber-200',
    textColor: 'text-amber-700',
    borderColor: 'border-amber-300',
    iconName: 'ChefHat',
  },
  WAITER: {
    label: 'WAITER - Nhân viên Phục vụ',
    description: 'Quyền tạo đơn order tại bàn, phục vụ khách hàng, gọi bếp & thu tiền hóa đơn.',
    badgeBg: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    textColor: 'text-emerald-700',
    borderColor: 'border-emerald-300',
    iconName: 'Utensils',
  },
};
