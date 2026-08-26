import type { NavigationTab } from '../types/navigation';
import type { KeycloakRole } from '../types/staff';

export interface BackendSecurityRule {
  path: string;
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'ALL';
  roles: KeycloakRole[] | 'permitAll';
  description: string;
  springSecurityMatcher: string;
  associatedTabs?: NavigationTab[];
}

/**
 * Spring Security WebFilterChain rules strictly defined in role-api.md
 */
export const BACKEND_SECURITY_RULES: BackendSecurityRule[] = [
  {
    path: '/identity/api/auth/login',
    method: 'POST',
    roles: 'permitAll',
    description: 'Đăng nhập lấy JWT access_token',
    springSecurityMatcher: '.pathMatchers("/identity/api/auth/login").permitAll()',
  },
  {
    path: '/identity/api/**',
    method: 'ALL',
    roles: ['ADMIN'],
    description: 'Quản lý tài khoản nhân viên, đổi mật khẩu, IAM Keycloak',
    springSecurityMatcher: '.pathMatchers("/identity/api/**").hasAnyRole("ADMIN")',
    associatedTabs: ['staff'],
  },
  {
    path: '/kitchen/api/**',
    method: 'ALL',
    roles: ['ADMIN', 'KITCHEN'],
    description: 'Xem đơn chờ nấu bếp KDS, cập nhật trạng thái COOKING / COOKED',
    springSecurityMatcher: '.pathMatchers("/kitchen/api/**").hasAnyRole("ADMIN", "KITCHEN")',
    associatedTabs: ['kitchen'],
  },
  {
    path: '/order/api/order/table',
    method: 'GET',
    roles: 'permitAll',
    description: 'Khách hàng tra cứu món ăn đã gọi tại bàn qua QR code',
    springSecurityMatcher: '.pathMatchers("/order/api/order/table").permitAll()',
  },
  {
    path: '/order/api/order',
    method: 'POST',
    roles: 'permitAll',
    description: 'Khách hàng gửi yêu cầu đặt món tại bàn',
    springSecurityMatcher: '.pathMatchers(HttpMethod.POST, "/order/api/order").permitAll()',
  },
  {
    path: '/order/api/**',
    method: 'ALL',
    roles: ['ADMIN', 'WAITER'],
    description: 'Quản lý danh sách đơn hàng POS, duyệt đơn, tạo đơn tại quầy',
    springSecurityMatcher: '.pathMatchers("/order/api/**").hasAnyRole("WAITER", "ADMIN")',
    associatedTabs: ['orders'],
  },
  {
    path: '/menu/api/**',
    method: 'GET',
    roles: 'permitAll',
    description: 'Xem thực đơn công khai (món ăn, danh mục, combo)',
    springSecurityMatcher: '.pathMatchers(HttpMethod.GET, "/menu/api/**").permitAll()',
    associatedTabs: ['foods'],
  },
  {
    path: '/menu/api/**',
    method: 'ALL',
    roles: ['ADMIN', 'KITCHEN'],
    description: 'Thêm, sửa, xóa, khóa món ăn, danh mục món và combo',
    springSecurityMatcher: '.pathMatchers("/menu/api/**").hasAnyRole("ADMIN", "KITCHEN")',
    associatedTabs: ['categories', 'foods', 'combos'],
  },
  {
    path: '/reservation/api/**',
    method: 'ALL',
    roles: ['ADMIN', 'WAITER'],
    description: 'Quản lý lịch đặt bàn trước của khách, nhận bàn và xếp chỗ',
    springSecurityMatcher: '.pathMatchers("/reservation/api/**").hasAnyRole("WAITER", "ADMIN")',
    associatedTabs: ['reservations'],
  },
  {
    path: '/restaurant/api/table/qrCode/**',
    method: 'GET',
    roles: 'permitAll',
    description: 'Quét mã QR bàn ăn để lấy thông tin bàn phục vụ',
    springSecurityMatcher: '.pathMatchers("/restaurant/api/table/qrCode/**").permitAll()',
  },
  {
    path: '/restaurant/api/table/**',
    method: 'ALL',
    roles: ['ADMIN', 'WAITER'],
    description: 'Nhân viên cập nhật trạng thái bàn (EMPTY, OCCUPIED, DIRTY, RESERVED)',
    springSecurityMatcher: '.pathMatchers("/restaurant/api/table/**").hasAnyRole("WAITER")',
    associatedTabs: ['tables'],
  },
  {
    path: '/restaurant/api/**',
    method: 'ALL',
    roles: ['ADMIN'],
    description: 'Quản lý cơ sở chi nhánh, sơ đồ tầng khu vực, cấu hình hệ thống',
    springSecurityMatcher: '.pathMatchers("/restaurant/api/**").hasAnyRole("ADMIN")',
    associatedTabs: ['overview', 'restaurants', 'floors', 'settings'],
  },
  {
    path: '/payment/api/**',
    method: 'ALL',
    roles: ['ADMIN', 'WAITER'],
    description: 'Tạo phiếu thanh toán, xuất hóa đơn & xác nhận thanh toán POS, theo dõi giao dịch',
    springSecurityMatcher: '.pathMatchers("/payment/api/**").hasAnyRole("WAITER", "ADMIN")',
    associatedTabs: ['payments', 'invoices', 'transactions'],
  },
  {
    path: '/customer/api/**',
    method: 'ALL',
    roles: ['ADMIN', 'WAITER'],
    description: 'Quản lý hồ sơ khách hàng, tích điểm thành viên và ưu đãi',
    springSecurityMatcher: '.pathMatchers("/customer/api/**").hasAnyRole("ADMIN", "WAITER")',
    associatedTabs: ['customers'],
  },
];

/**
 * Route-level tab permissions mapping matching backend role-api.md
 */
export const TAB_PERMISSIONS: Record<NavigationTab, KeycloakRole[]> = {
  overview: ['ADMIN'],
  restaurants: ['ADMIN'],
  floors: ['ADMIN'],
  tables: ['ADMIN', 'WAITER'],
  reservations: ['ADMIN', 'WAITER'],
  categories: ['ADMIN', 'KITCHEN'],
  foods: ['ADMIN', 'KITCHEN', 'WAITER'],
  combos: ['ADMIN', 'KITCHEN'],
  orders: ['ADMIN', 'WAITER'],
  payments: ['ADMIN', 'WAITER'],
  invoices: ['ADMIN', 'WAITER'],
  transactions: ['ADMIN', 'WAITER'],
  kitchen: ['ADMIN', 'KITCHEN'],
  customers: ['ADMIN', 'WAITER'],
  staff: ['ADMIN'],
  settings: ['ADMIN'],
};

/**
 * Checks if a given role is allowed to access a tab
 */
export function canAccessTab(tab: NavigationTab, role: KeycloakRole | undefined): boolean {
  if (!role) return false;
  const allowed = TAB_PERMISSIONS[tab];
  return allowed ? allowed.includes(role) : false;
}

/**
 * Gets the primary/default landing tab for a role upon login
 */
export function getDefaultTabForRole(role: KeycloakRole): NavigationTab {
  switch (role) {
    case 'ADMIN':
      return 'restaurants';
    case 'KITCHEN':
      return 'kitchen';
    case 'WAITER':
      return 'tables';
    default:
      return 'tables';
  }
}

/**
 * Gets all backend security rules associated with a specific tab
 */
export function getBackendRulesForTab(tab: NavigationTab): BackendSecurityRule[] {
  return BACKEND_SECURITY_RULES.filter(
    (rule) => rule.associatedTabs && rule.associatedTabs.includes(tab)
  );
}

/**
 * Returns human readable description of required roles for a tab
 */
export function getTabRoleDescription(tab: NavigationTab): string {
  const roles = TAB_PERMISSIONS[tab] || [];
  return roles.join(', ');
}
