export type NavigationTab =
  | 'overview'
  | 'restaurants'
  | 'floors'
  | 'tables'
  | 'reservations'
  | 'categories'
  | 'foods'
  | 'combos'
  | 'orders'
  | 'payments'
  | 'invoices'
  | 'transactions'
  | 'kitchen'
  | 'customers'
  | 'staff'
  | 'settings';

export interface SubMenuItem {
  id: NavigationTab;
  label: string;
  badge?: number | string;
  badgeColor?: string;
}

export interface MenuItem {
  id: string;
  label: string;
  icon: string;
  subItems?: SubMenuItem[];
  tabId?: NavigationTab;
  badge?: number | string;
  badgeColor?: string;
}
