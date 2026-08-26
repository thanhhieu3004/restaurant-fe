import React from 'react';
import {
  Building2,
  LayoutDashboard,
  Plus,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import type { NavigationTab } from '../types/navigation';
import { useAuth } from '../context/AuthContext';
import { canAccessTab } from '../utils/rbac';
import { AccessDeniedView } from './Auth/AccessDeniedView';
import { RestaurantList } from './Restaurant/RestaurantList';
import { FloorList } from './Restaurant/FloorList';
import { TableList } from './Restaurant/TableList';
import { CategoryList } from './Menu/CategoryList';
import { FoodList } from './Menu/FoodList';
import { ComboList } from './Menu/ComboList';
import { OrderList } from './Order/OrderList';
import { PaymentList } from './Payment/PaymentList';
import { TransactionList } from './Payment/TransactionList';
import { KitchenView } from './Kitchen/KitchenView';
import { ReservationList } from './Reservation/ReservationList';
import { CustomerList } from './Customer/CustomerList';
import { StaffList } from './Staff/StaffList';

interface MainContentProps {
  activeTab: NavigationTab;
  onNavigateTab: (tab: NavigationTab) => void;
  onOpenInspector?: () => void;
}

export const MainContentPlaceholder: React.FC<MainContentProps> = ({
  activeTab,
  onNavigateTab,
  onOpenInspector,
}) => {
  const { user } = useAuth();

  // Role-based Access Control Guard for Frontend Route
  if (!canAccessTab(activeTab, user?.role)) {
    return (
      <AccessDeniedView
        attemptedTab={activeTab}
        onNavigateTab={onNavigateTab}
        onOpenInspector={onOpenInspector}
      />
    );
  }

  if (activeTab === 'overview' || activeTab === 'restaurants') {
    return <RestaurantList />;
  }

  if (activeTab === 'floors') {
    return <FloorList />;
  }

  if (activeTab === 'tables') {
    return <TableList />;
  }

  if (activeTab === 'reservations') {
    return <ReservationList />;
  }

  if (activeTab === 'categories') {
    return <CategoryList />;
  }

  if (activeTab === 'foods') {
    return <FoodList />;
  }

  if (activeTab === 'combos') {
    return <ComboList />;
  }

  if (activeTab === 'orders') {
    return <OrderList />;
  }

  if (activeTab === 'payments' || activeTab === 'invoices') {
    return <PaymentList />;
  }

  if (activeTab === 'transactions') {
    return <TransactionList />;
  }

  if (activeTab === 'kitchen') {
    return <KitchenView />;
  }

  if (activeTab === 'customers') {
    return <CustomerList />;
  }

  if (activeTab === 'staff') {
    return <StaffList />;
  }

  const tabDetails: Record<
    Exclude<
      NavigationTab,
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
    >,
    {
      title: string;
      desc: string;
      stats: { label: string; value: string; change: string }[];
      actionLabel: string;
    }
  > = {
    settings: {
      title: 'Cấu hình hệ thống',
      desc: 'Thiết lập thông tin nhà hàng, máy in hóa đơn, VAT, kết nối cổng thanh toán QR code.',
      stats: [
        { label: 'Trạng thái máy in', value: '3/3 Online', change: 'In hóa đơn tốt' },
        { label: 'Cổng thanh toán QR', value: 'VietQR / MoMo', change: 'Đã kết nối' },
      ],
      actionLabel: 'Lưu cấu hình',
    },
  };

  const current = tabDetails[activeTab as keyof typeof tabDetails] || {
    title: 'Phân hệ quản lý',
    desc: 'Theo dõi thông tin hệ thống',
    stats: [],
    actionLabel: 'Thao tác',
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Module Title Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Phân hệ đang chọn</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            {current.title}
          </h2>
          <p className="text-sm text-slate-500 max-w-2xl">{current.desc}</p>
        </div>

        <button
          type="button"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-all shadow-sm shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{current.actionLabel}</span>
        </button>
      </div>

      {/* Metrics Quick Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {current.stats.map((stat, idx) => (
          <div
            key={idx}
            className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-2xs hover:border-slate-300 transition-all"
          >
            <p className="text-xs font-semibold text-slate-500">{stat.label}</p>
            <p className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
              {stat.value}
            </p>
            <p className="text-xs font-medium text-emerald-600 mt-2 flex items-center gap-1">
              <span>{stat.change}</span>
            </p>
          </div>
        ))}
      </div>

      {/* Module Navigation Shortcut Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Building2 className="w-4 h-4 text-blue-600" />
          <span>Chuyển nhanh sang Quản lý nhà hàng, tầng & bàn</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { id: 'restaurants' as NavigationTab, label: 'Nhà hàng', desc: 'Quản lý chuỗi cơ sở' },
            { id: 'floors' as NavigationTab, label: 'Tầng', desc: 'Khu vực & vị trí' },
            { id: 'tables' as NavigationTab, label: 'Bàn ăn', desc: 'Sơ đồ & mã QR bàn' },
          ].map((sub) => (
            <button
              key={sub.id}
              type="button"
              onClick={() => onNavigateTab(sub.id)}
              className="p-3.5 rounded-xl text-left border bg-slate-50 border-slate-200/80 hover:bg-slate-100/80 hover:border-slate-300 transition-all cursor-pointer flex items-center justify-between group"
            >
              <div>
                <p className="text-xs font-bold text-slate-800">{sub.label}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{sub.desc}</p>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
            </button>
          ))}
        </div>
      </div>

      {/* Placeholder Notice Box */}
      <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 text-blue-600 flex items-center justify-center mx-auto shadow-2xs">
          <LayoutDashboard className="w-6 h-6" />
        </div>
        <div className="max-w-md mx-auto space-y-1">
          <h3 className="text-base font-bold text-slate-800">
            Khung giao diện phân hệ "{current.title}"
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Các tính năng quản lý Nhà hàng, Tầng và Bàn ăn đã hoàn thiện đầy đủ. Bạn có thể bấm vào các thẻ trên để chuyển tới phân hệ Nhà hàng, Tầng và Bàn ăn.
          </p>
        </div>
      </div>
    </div>
  );
};
