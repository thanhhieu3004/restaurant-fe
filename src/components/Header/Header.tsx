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
} from 'lucide-react';

import type { NavigationTab } from '../../types/navigation';
import { useAuth } from '../../context/AuthContext';

interface HeaderProps {
  activeTab: NavigationTab;
  onOpenMobileMenu: () => void;
  onSwitchToCustomer?: () => void;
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
  kitchen: { title: 'Điều phối bếp nấu (KDS)', category: 'Vận hành bếp' },
  customers: { title: 'Danh sách khách hàng', category: 'Khách hàng' },
  staff: { title: 'Danh sách nhân viên & phân quyền', category: 'Nhân sự' },
  settings: { title: 'Cấu hình hệ thống', category: 'Hệ thống' },
};

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onOpenMobileMenu,
  onSwitchToCustomer,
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
      className="h-16 bg-white border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between sticky top-0 z-30 shadow-2xs"
    >
      {/* Left: Mobile Toggle & Breadcrumbs */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          id="mobile-sidebar-toggle"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          title="Mở menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex flex-col">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
            <Store className="w-3.5 h-3.5 text-slate-400" />
            <span>{currentTabInfo.category}</span>
            <ChevronRight className="w-3 h-3 text-slate-300" />
            <span className="text-slate-700 font-semibold">{currentTabInfo.title}</span>
          </div>
          <h1 className="text-lg font-bold text-slate-900 tracking-tight leading-tight hidden sm:block">
            {currentTabInfo.title}
          </h1>
        </div>
      </div>

      {/* Right: Quick Indicators & Profile Actions */}
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Real-time System Status Pill */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-xs font-semibold">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <Wifi className="w-3.5 h-3.5 text-emerald-600" />
          <span>POS & Bếp Hoạt Động</span>
        </div>

        {/* Live Clock / Shift Indicator */}
        <div className="hidden xl:flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100/80 text-slate-600 text-xs font-medium">
          <Clock className="w-3.5 h-3.5 text-slate-500" />
          <span>{user?.shift || 'Ca Sáng (08:00 - 16:00)'}</span>
        </div>

        {/* Notifications Button */}
        <button
          type="button"
          id="notifications-button"
          className="relative p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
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
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all shadow-xs active:scale-95 cursor-pointer"
            title="Mở giao diện Khách hàng gọi món QR"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-200" />
            <span>Giao Diện Khách (QR)</span>
          </button>
        )}

        {/* User Pill Header */}
        <div className="pl-2 border-l border-slate-200 flex items-center gap-2">
          <div className="hidden sm:flex flex-col text-right">
            <span className="text-xs font-bold text-slate-800 leading-tight">
              {user?.fullName}
            </span>
            <span className="text-[10px] text-slate-500">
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
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer ml-1"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
