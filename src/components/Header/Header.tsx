import React from 'react';
import {
  Menu,
  Bell,
  Wifi,
  Clock,
  Sparkles,
  ChevronRight,
  Store,
  ShieldCheck,
  ChefHat,
  Utensils,
  LogOut,
  KeyRound,
} from 'lucide-react';

import type { NavigationTab } from '../../types/navigation';
import { useAuth } from '../../context/AuthContext';

interface HeaderProps {
  activeTab: NavigationTab;
  onOpenMobileMenu: () => void;
  onSwitchToCustomer?: () => void;
  onOpenInspector?: () => void;
}

const tabTitles: Record<NavigationTab, { title: string; category: string }> = {
  overview: { title: 'Tổng quan nhà hàng', category: 'Quản lý nhà hàng' },
  restaurants: { title: 'Danh sách nhà hàng & cơ sở', category: 'Quản lý nhà hàng' },
  floors: { title: 'Sơ đồ tầng & khu vực', category: 'Quản lý nhà hàng' },
  tables: { title: 'Sơ đồ bàn ăn', category: 'Quản lý nhà hàng' },
  reservations: { title: 'Quản lý lịch đặt bàn', category: 'Hệ thống & Vận hành' },
  categories: { title: 'Danh mục món ăn', category: 'Quản lý món ăn' },
  foods: { title: 'Danh sách món ăn', category: 'Quản lý món ăn' },
  combos: { title: 'Quản lý Combo & Chi tiết Combo', category: 'Quản lý món ăn' },
  orders: { title: 'Danh sách đơn đặt món', category: 'Đơn hàng & POS' },
  payments: { title: 'Quản lý thanh toán', category: 'Tài chính & POS' },
  invoices: { title: 'Quản lý hóa đơn', category: 'Quản lý thanh toán' },
  transactions: { title: 'Quản lý giao dịch', category: 'Quản lý thanh toán' },
  kitchen: { title: 'Điều phối bếp nấu (KDS)', category: 'Vận hành bếp' },
  customers: { title: 'Danh sách khách hàng', category: 'Khách hàng' },
  staff: { title: 'Danh sách nhân viên & phân quyền', category: 'Nhân sự' },
  settings: { title: 'Cấu hình hệ thống', category: 'Hệ thống' },
};

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onOpenMobileMenu,
  onSwitchToCustomer,
  onOpenInspector,
}) => {
  const { user, logout } = useAuth();

  const currentTabInfo = tabTitles[activeTab] || {
    title: 'Quản lý nhà hàng',
    category: 'Hệ thống',
  };

  const getRoleIcon = () => {
    if (user?.role === 'ADMIN') return <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />;
    if (user?.role === 'KITCHEN') return <ChefHat className="w-3.5 h-3.5 text-amber-600" />;
    return <Utensils className="w-3.5 h-3.5 text-emerald-600" />;
  };

  const getRoleBadgeStyle = () => {
    if (user?.role === 'ADMIN') return 'bg-purple-100 text-purple-800 border-purple-200';
    if (user?.role === 'KITCHEN') return 'bg-amber-100 text-amber-800 border-amber-200';
    return 'bg-emerald-100 text-emerald-800 border-emerald-200';
  };

  return (
    <header
      id="admin-header"
      className="h-16 bg-[#FDFBF9] border-b border-[#DED6D1] px-4 lg:px-8 flex items-center justify-between sticky top-0 z-30 shadow-2xs"
    >
      {/* Left: Mobile Toggle & Breadcrumbs */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          id="mobile-sidebar-toggle"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-lg text-[#5C534E] hover:bg-[#EFE9E4] transition-colors cursor-pointer"
          title="Mở menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex flex-col">
          <div className="flex items-center gap-1.5 text-xs text-[#7B716B] font-medium">
            <Store className="w-3.5 h-3.5 text-[#9B8E87]" />
            <span>{currentTabInfo.category}</span>
            <ChevronRight className="w-3 h-3 text-[#B7AAA3]" />
            <span className="text-[#5C534E] font-semibold">{currentTabInfo.title}</span>
          </div>
          <h1 className="text-lg font-bold text-[#2E2825] tracking-tight leading-tight hidden sm:block">
            {currentTabInfo.title}
          </h1>
        </div>
      </div>

      {/* Right: Quick Indicators & Profile Actions */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Token Payload Inspector Button */}
        {onOpenInspector && (
          <button
            type="button"
            onClick={onOpenInspector}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#F0EAE5] hover:bg-[#E8E0D9] text-[#5C534E] border border-[#DDD3CC] text-xs font-semibold transition-all cursor-pointer shadow-2xs"
            title="Xem Payload access_token & phân quyền Role"
          >
            <KeyRound className="w-3.5 h-3.5 text-[#5C534E]" />
            <span className="hidden md:inline">Payload & Role</span>
          </button>
        )}

        {/* Real-time System Status Pill */}
        <div className="hidden lg:flex items-center gap-2 px-3 py-1 rounded-full bg-[#F3EEEA] border border-[#D9D0CA] text-[#5C534E] text-xs font-semibold">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#A3958C] opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#7F726A]"></span>
          </span>
          <Wifi className="w-3.5 h-3.5 text-[#6F635C]" />
          <span>POS & Bếp Hoạt Động</span>
        </div>

        {/* Live Clock / Shift Indicator */}
        <div className="hidden xl:flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#F2ECE8] text-[#6E625C] text-xs font-medium">
          <Clock className="w-3.5 h-3.5 text-[#7E716A]" />
          <span>{user?.shift || 'Ca Sáng (08:00 - 16:00)'}</span>
        </div>

        {/* Notifications Button */}
        <button
          type="button"
          id="notifications-button"
          className="relative p-2 rounded-lg text-[#7A6F69] hover:text-[#2E2825] hover:bg-[#EFE9E4] transition-colors cursor-pointer"
          title="Thông báo hệ thống"
        >
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
        </button>

        {/* Quick Action Primary Button */}
        {onSwitchToCustomer && (
          <button
            type="button"
            onClick={onSwitchToCustomer}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5C534E] hover:bg-[#4A433F] text-white font-bold text-xs transition-all shadow-xs active:scale-95 cursor-pointer"
            title="Mở giao diện Khách hàng gọi món QR"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#DCCFC6]" />
            <span>Giao Diện Khách (QR)</span>
          </button>
        )}

        {/* User Pill Header */}
        <div className="pl-2 border-l border-[#E2D9D3] flex items-center gap-2">
          <div className="hidden sm:flex flex-col text-right">
            <span className="text-xs font-bold text-[#3E3632] leading-tight">
              {user?.fullName}
            </span>
            <span className="text-[10px] text-[#7B706A]">
              {user?.title}
            </span>
          </div>

          <div className={`px-2 py-0.5 rounded border text-[11px] font-bold flex items-center gap-1 ${getRoleBadgeStyle()}`}>
            {getRoleIcon()}
            <span>{user?.role}</span>
          </div>

          <button
            type="button"
            onClick={logout}
            title="Đăng xuất"
            className="p-1.5 rounded-lg text-[#9A8D86] hover:text-[#5C534E] hover:bg-[#EFE8E3] transition-colors cursor-pointer ml-1"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
