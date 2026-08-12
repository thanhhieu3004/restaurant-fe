import type { NavigationTab } from '../types/navigation';
import type { KeycloakRole } from '../types/staff';

export type { NavigationTab };

export interface NavGroup {
  groupName?: string;
  items: NavItemConfig[];
}

export interface NavItemConfig {
  id: string;
  label: string;
  iconName: 'Building2' | 'ShoppingBag' | 'ChefHat' | 'Users' | 'UserCheck' | 'LayoutDashboard' | 'Layers' | 'Utensils' | 'Settings' | 'Calendar';
  tabId?: NavigationTab;
  badge?: string | number;
  badgeType?: 'info' | 'warning' | 'danger' | 'success';
  roles?: KeycloakRole[];
  subItems?: {
    id: NavigationTab;
    label: string;
    iconName?: string;
    badge?: string | number;
    badgeType?: 'info' | 'warning' | 'danger' | 'success';
    roles?: KeycloakRole[];
  }[];
}

export const navigationConfig: NavGroup[] = [
  {
    groupName: 'HỆ THỐNG VÀ VẬN HÀNH',
    items: [
      {
        id: 'restaurant_management',
        label: 'Quản lý nhà hàng',
        iconName: 'Building2',
        roles: ['ADMIN', 'WAITER'],
        subItems: [
          {
            id: 'overview',
            label: 'Tổng quan',
            roles: ['ADMIN'],
          },
          {
            id: 'restaurants',
            label: 'Nhà hàng',
            badge: '3 cơ sở',
            badgeType: 'info',
            roles: ['ADMIN'],
          },
          {
            id: 'floors',
            label: 'Tầng',
            roles: ['ADMIN'],
          },
          {
            id: 'tables',
            label: 'Bàn ăn',
            badge: '48 bàn',
            badgeType: 'info',
            roles: ['ADMIN', 'WAITER'],
          },
          {
            id: 'reservations',
            label: 'Lịch đặt bàn',
            badge: '6 đặt bàn',
            badgeType: 'warning',
            roles: ['ADMIN', 'WAITER'],
          },
        ],
      },
      {
        id: 'reservations_management',
        label: 'Quản lý lịch đặt bàn',
        iconName: 'Calendar',
        tabId: 'reservations',
        badge: '6 mới',
        badgeType: 'warning',
        roles: ['ADMIN', 'WAITER'],
      },
      {
        id: 'food_management',
        label: 'Quản lý món ăn',
        iconName: 'Utensils',
        roles: ['ADMIN', 'KITCHEN', 'WAITER'],
        subItems: [
          {
            id: 'categories',
            label: 'Danh mục món ăn',
            roles: ['ADMIN', 'KITCHEN'],
          },
          {
            id: 'foods',
            label: 'Món ăn',
            badge: '14 món',
            badgeType: 'info',
            roles: ['ADMIN', 'KITCHEN', 'WAITER'],
          },
          {
            id: 'combos',
            label: 'Combo & Chi tiết',
            badge: '4 combo',
            badgeType: 'success',
            roles: ['ADMIN', 'KITCHEN'],
          },
        ],
      },
      {
        id: 'orders_management',
        label: 'Quản lý đơn đặt món',
        iconName: 'ShoppingBag',
        tabId: 'orders',
        badge: '12 mới',
        badgeType: 'warning',
        roles: ['ADMIN', 'WAITER'],
      },
      {
        id: 'kitchen_management',
        label: 'Quản lý đơn bếp nấu',
        iconName: 'ChefHat',
        tabId: 'kitchen',
        badge: '5 chờ nấu',
        badgeType: 'danger',
        roles: ['ADMIN', 'KITCHEN'],
      },
    ],
  },
  {
    groupName: 'CON NGƯỜI & ĐỐI TÁC',
    items: [
      {
        id: 'customers_management',
        label: 'Quản lý khách hàng',
        iconName: 'Users',
        tabId: 'customers',
        roles: ['ADMIN', 'WAITER'],
      },
      {
        id: 'staff_management',
        label: 'Quản lý nhân viên',
        iconName: 'UserCheck',
        tabId: 'staff',
        badge: '24 nhân sự',
        badgeType: 'success',
        roles: ['ADMIN'],
      },
    ],
  },
];

/**
  Filters navigation groups and items based on user's role
 */
export function filterNavigationByRole(role: KeycloakRole): NavGroup[] {
  return navigationConfig
    .map((group) => {
      const filteredItems = group.items
        .map((item) => {
          // Check parent item roles
          if (item.roles && !item.roles.includes(role)) {
            return null;
          }

          // Filter sub items if any
          if (item.subItems) {
            const filteredSub = item.subItems.filter(
              (sub) => !sub.roles || sub.roles.includes(role)
            );

            if (filteredSub.length === 0) {
              return null; // Don't show parent if no sub items accessible
            }

            return {
              ...item,
              subItems: filteredSub,
            };
          }

          return item;
        })
        .filter((item): item is NavItemConfig => item !== null);

      if (filteredItems.length === 0) return null;

      return {
        ...group,
        items: filteredItems,
      };
    })
    .filter((group): group is NavGroup => group !== null);
}

/**
 * Returns all NavigationTab IDs accessible by a role
 */
export function getAllowedTabsForRole(role: KeycloakRole): NavigationTab[] {
  const filtered = filterNavigationByRole(role);
  const allowedTabs: NavigationTab[] = [];

  filtered.forEach((group) => {
    group.items.forEach((item) => {
      if (item.tabId) {
        allowedTabs.push(item.tabId);
      }
      if (item.subItems) {
        item.subItems.forEach((sub) => {
          allowedTabs.push(sub.id);
        });
      }
    });
  });

  return Array.from(new Set(allowedTabs));
}
