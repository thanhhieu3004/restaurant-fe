import React from 'react';
import {
  Utensils,
  QrCode,
  ShoppingBag,
  Clock,
  Calendar,
  Gift,
  MapPin,
  Settings,
} from 'lucide-react';
import type { Table, Floor, Restaurant } from '../../types/restaurant';

export type CustomerTab = 'menu' | 'orders' | 'reservation' | 'loyalty';

interface CustomerHeaderProps {
  activeTab: CustomerTab;
  onSelectTab: (tab: CustomerTab) => void;
  selectedTable: { table: Table; floor: Floor; restaurant: Restaurant } | null;
  onOpenTableSelector: () => void;
  cartCount: number;
  cartTotal: number;
  onOpenCart: () => void;
  onSwitchToAdmin: () => void;
}

export const CustomerHeader: React.FC<CustomerHeaderProps> = ({
  activeTab,
  onSelectTab,
  selectedTable,
  onOpenTableSelector,
  cartCount,
  cartTotal,
  onOpenCart,
  onSwitchToAdmin,
}) => {
  const formatVND = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price);
  };

  return (
    <header className="bg-slate-900 text-white sticky top-0 z-30 shadow-md border-b border-slate-800">
      {/* Top Notice / Admin Switcher Bar */}
      <div className="bg-slate-950/80 px-4 py-1.5 border-b border-slate-800 flex items-center justify-between text-[11px] text-slate-300">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="font-semibold text-slate-200">
            Giao diện Khách hàng gọi món QR & Đặt bàn
          </span>
        </div>

        <button
          type="button"
          onClick={onSwitchToAdmin}
          className="flex items-center gap-1 px-2.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold transition-colors cursor-pointer border border-slate-700"
        >
          <Settings className="w-3 h-3 text-blue-400" />
          <span>Về trang Quản trị POS</span>
        </button>
      </div>

      {/* Main Bar */}
      <div className="px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
        {/* Brand & Location */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-black shadow-md shrink-0">
            <Utensils className="w-5 h-5" />
          </div>

          <div className="flex flex-col">
            <h1 className="text-base font-black tracking-tight text-white leading-tight">
              {selectedTable?.restaurant.name || 'RestaurantOS - Phố Cổ'}
            </h1>
            {/* Table Badge Selector */}
            <button
              type="button"
              onClick={onOpenTableSelector}
              className="inline-flex items-center gap-1.5 text-xs text-blue-400 font-bold hover:text-blue-300 transition-colors mt-0.5 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-blue-500" />
              {selectedTable ? (
                <span>
                  Bàn {selectedTable.table.tableNumber} • {selectedTable.floor.name}
                </span>
              ) : (
                <span className="text-amber-400 font-bold underline underline-offset-2">
                  Bấm để chọn bàn ăn
                </span>
              )}
              <QrCode className="w-3.5 h-3.5 text-slate-400 ml-1" />
            </button>
          </div>
        </div>

        {/* Right Actions: Cart Button */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenCart}
            className="relative px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md transition-all cursor-pointer flex items-center gap-2 active:scale-95"
          >
            <ShoppingBag className="w-4.5 h-4.5" />
            <div className="hidden sm:flex flex-col text-left">
              <span className="text-[10px] text-blue-100 leading-none">Giỏ hàng</span>
              <span className="text-xs font-black leading-tight">
                {formatVND(cartTotal)}
              </span>
            </div>

            {cartCount > 0 && (
              <span className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 text-[11px] font-black flex items-center justify-center shadow-xs">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Navigation Tabs Bar */}
      <div className="px-4 sm:px-6 lg:px-8 border-t border-slate-800 bg-slate-900/90 flex items-center gap-2 overflow-x-auto scrollbar-none py-2">
        <button
          type="button"
          onClick={() => onSelectTab('menu')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
            activeTab === 'menu'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Utensils className="w-3.5 h-3.5" />
          <span>Thực Đơn Điện Tử</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('orders')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
            activeTab === 'orders'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Đơn Tại Bàn</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('reservation')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
            activeTab === 'reservation'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>Đặt Bàn Trước</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('loyalty')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
            activeTab === 'loyalty'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Gift className="w-3.5 h-3.5" />
          <span>Tích Điểm Thành Viên</span>
        </button>
      </div>
    </header>
  );
};
