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
    <header className="bg-[#5C534E] text-white sticky top-0 z-30 shadow-md border-b border-[#4A433F]">
      {/* Top Notice / Admin Switcher Bar */}
      <div className="bg-[#4A433F] px-4 py-1.5 border-b border-[#3F3936] flex items-center justify-between text-[11px] text-[#DDD3CC]">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#D8C9BE] opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#BFAEA2]"></span>
          </span>
          <span className="font-semibold text-[#F2EAE4]">
            Giao diện Khách hàng gọi món QR & Đặt bàn
          </span>
        </div>

        <button
          type="button"
          onClick={onSwitchToAdmin}
          className="flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#665C57] hover:bg-[#746963] text-[#F1E8E2] font-bold transition-colors cursor-pointer border border-[#847A74]"
        >
          <Settings className="w-3 h-3 text-[#E3D6CC]" />
          <span>Về trang Quản trị POS</span>
        </button>
      </div>

      {/* Main Bar */}
      <div className="px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
        {/* Brand & Location */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#796D66] to-[#94877F] flex items-center justify-center text-white font-black shadow-md shadow-[#3F3936]/30 shrink-0">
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
              className="inline-flex items-center gap-1.5 text-xs text-[#EBDDD2] font-bold hover:text-white transition-colors mt-0.5 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-[#DCCDC2]" />
              {selectedTable ? (
                <span>
                  Bàn {selectedTable.table.tableNumber} • {selectedTable.floor.name}
                </span>
              ) : (
                <span className="text-amber-400 font-bold underline underline-offset-2">
                  Bấm để chọn bàn ăn
                </span>
              )}
              <QrCode className="w-3.5 h-3.5 text-[#CBBEB5] ml-1" />
            </button>
          </div>
        </div>

        {/* Right Actions: Cart Button */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenCart}
            className="relative px-3.5 py-2 rounded-xl bg-[#3F3936] hover:bg-[#342F2C] text-white font-bold text-xs shadow-md transition-all cursor-pointer flex items-center gap-2 active:scale-95"
          >
            <ShoppingBag className="w-4.5 h-4.5" />
            <div className="hidden sm:flex flex-col text-left">
              <span className="text-[10px] text-[#E6D8CD] leading-none">Giỏ hàng</span>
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
      <div className="px-4 sm:px-6 lg:px-8 border-t border-[#7B6F68] bg-[#665C57] flex items-center gap-2 overflow-x-auto scrollbar-none py-2">
        <button
          type="button"
          onClick={() => onSelectTab('menu')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
            activeTab === 'menu'
              ? 'bg-[#3F3936] text-white shadow-xs'
              : 'text-[#E2D5CC] hover:text-white hover:bg-[#554C48]'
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
              ? 'bg-[#3F3936] text-white shadow-xs'
              : 'text-[#E2D5CC] hover:text-white hover:bg-[#554C48]'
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
              ? 'bg-[#3F3936] text-white shadow-xs'
              : 'text-[#E2D5CC] hover:text-white hover:bg-[#554C48]'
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
              ? 'bg-[#3F3936] text-white shadow-xs'
              : 'text-[#E2D5CC] hover:text-white hover:bg-[#554C48]'
          }`}
        >
          <Gift className="w-3.5 h-3.5" />
          <span>Tích Điểm Thành Viên</span>
        </button>
      </div>
    </header>
  );
};
