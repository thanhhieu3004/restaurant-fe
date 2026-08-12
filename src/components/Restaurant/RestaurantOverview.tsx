import React, { useState, useEffect } from 'react';
import {
  Building2,
  Layers,
  Utensils,
  Plus,
  ArrowRight,
  Sparkles,
  Users,
  QrCode,
  Store,
  CheckCircle2,
  Clock,
  RefreshCw,
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import type { TableStatus } from '../../types/restaurant';
import type { NavigationTab } from '../../types/navigation';
import { QrCodeModal } from './QrCodeModal';

interface OverviewProps {
  onNavigateTab: (tab: NavigationTab) => void;
}

export const RestaurantOverview: React.FC<OverviewProps> = ({ onNavigateTab }) => {
  const {
    restaurants,
    floors,
    tables,
    selectedRestaurantId,
    setSelectedRestaurantId,
    getFloorsByRestaurant,
    getTablesByRestaurant,
    updateTableStatus,
  } = useRestaurant();

  const currentRestaurant =
    restaurants.find((r) => r.id === selectedRestaurantId) || restaurants[0];

  const currentFloors = currentRestaurant
    ? getFloorsByRestaurant(currentRestaurant.id)
    : [];
  const currentTables = currentRestaurant
    ? getTablesByRestaurant(currentRestaurant.id)
    : [];

  const [activeFloorId, setActiveFloorId] = useState<number | null>(
    currentFloors[0]?.id || null
  );

  // Sync active floor id if selected restaurant changes
  useEffect(() => {
    if (currentFloors.length > 0) {
      if (!currentFloors.some((f) => f.id === activeFloorId)) {
        setActiveFloorId(currentFloors[0].id);
      }
    } else {
      setActiveFloorId(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedRestaurantId, currentFloors.length]);

  // QR Modal State
  const [selectedQrTableId, setSelectedQrTableId] = useState<number | null>(null);

  // Table Statistics
  const totalTables = currentTables.length;
  const occupiedTables = currentTables.filter((t) => t.status === 'OCCUPIED').length;
  const emptyTables = currentTables.filter((t) => t.status === 'EMPTY').length;
  const reservedTables = currentTables.filter((t) => t.status === 'RESERVED').length;
  const dirtyTables = currentTables.filter((t) => t.status === 'DIRTY').length;
  const totalCapacity = currentTables.reduce((acc, t) => acc + t.maxPerson, 0);

  const occupancyRate = totalTables > 0 ? Math.round((occupiedTables / totalTables) * 100) : 0;

  // Selected Floor Tables
  const selectedFloorTables = activeFloorId
    ? currentTables.filter((t) => t.floorId === activeFloorId)
    : currentTables;

  const activeFloorObj = floors.find((f) => f.id === activeFloorId);

  const qrTableObj = tables.find((t) => t.id === selectedQrTableId);

  const getStatusBadge = (status: TableStatus) => {
    switch (status) {
      case 'EMPTY':
        return {
          label: 'Bàn trống',
          color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          dot: 'bg-emerald-500',
        };
      case 'OCCUPIED':
        return {
          label: 'Đang có khách',
          color: 'bg-rose-50 text-rose-700 border-rose-200',
          dot: 'bg-rose-500 animate-pulse',
        };
      case 'RESERVED':
        return {
          label: 'Đã đặt trước',
          color: 'bg-amber-50 text-amber-700 border-amber-200',
          dot: 'bg-amber-500',
        };
      case 'DIRTY':
        return {
          label: 'Cần dọn dẹp',
          color: 'bg-purple-50 text-purple-700 border-purple-200',
          dot: 'bg-purple-500',
        };
      case 'MAINTENANCE':
        return {
          label: 'Tạm bảo trì',
          color: 'bg-slate-100 text-slate-600 border-slate-200',
          dot: 'bg-slate-400',
        };
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Top Banner & Branch Switcher */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Tổng Quan Hệ Thống Bàn</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            {currentRestaurant?.name || 'Tổng quan nhà hàng'}
          </h2>
          <p className="text-sm text-slate-500 flex items-center gap-2">
            <Store className="w-4 h-4 text-slate-400" />
            <span>{currentRestaurant?.address}</span>
            <span className="text-slate-300">•</span>
            <span>ĐT: {currentRestaurant?.phone}</span>
          </p>
        </div>

        {/* Branch Selector Pill */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex flex-col">
            <label className="text-[11px] text-slate-400 font-semibold uppercase">
              Chọn chi nhánh
            </label>
            <select
              value={selectedRestaurantId}
              onChange={(e) => setSelectedRestaurantId(Number(e.target.value))}
              className="px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none cursor-pointer"
            >
              {restaurants.map((res) => (
                <option key={res.id} value={res.id}>
                  {res.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('tables')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-all shadow-sm cursor-pointer mt-3 sm:mt-0"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm bàn mới</span>
          </button>
        </div>
      </div>

      {/* Real-time Status Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Tỷ lệ lấp đầy</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Utensils className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{occupancyRate}%</p>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2 overflow-hidden">
            <div
              className="bg-blue-600 h-full rounded-full transition-all duration-500"
              style={{ width: `${occupancyRate}%` }}
            />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-emerald-100 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-700">Bàn trống</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{emptyTables} bàn</p>
          <p className="text-xs text-slate-500 mt-1">Sẵn sàng đón khách</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-rose-100 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-700">Đang có khách</span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{occupiedTables} bàn</p>
          <p className="text-xs text-slate-500 mt-1">Đang dùng bữa</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-amber-100 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-700">Đặt trước</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{reservedTables} bàn</p>
          <p className="text-xs text-slate-500 mt-1">Khách sắp đến</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-purple-100 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-purple-700">Cần dọn dẹp</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <RefreshCw className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{dirtyTables} bàn</p>
          <p className="text-xs text-slate-500 mt-1">Cần phục vụ dọn bàn</p>
        </div>
      </div>

      {/* Sub-module Navigation Shortcut Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Building2 className="w-4 h-4 text-blue-600" />
          <span>Mục quản lý hệ thống & vận hành nhà hàng</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => onNavigateTab('restaurants')}
            className="p-4 rounded-xl text-left border border-slate-200 bg-slate-50 hover:bg-slate-100/80 hover:border-slate-300 transition-all cursor-pointer flex items-center justify-between group"
          >
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <Store className="w-4 h-4 text-blue-600" />
                <p className="text-sm font-bold text-slate-800">Quản lý Nhà Hàng</p>
              </div>
              <p className="text-xs text-slate-500">{restaurants.length} chi nhánh chuỗi</p>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('floors')}
            className="p-4 rounded-xl text-left border border-slate-200 bg-slate-50 hover:bg-slate-100/80 hover:border-slate-300 transition-all cursor-pointer flex items-center justify-between group"
          >
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-600" />
                <p className="text-sm font-bold text-slate-800">Quản lý Tầng / Khu Vực</p>
              </div>
              <p className="text-xs text-slate-500">{currentFloors.length} tầng tại chi nhánh này</p>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('tables')}
            className="p-4 rounded-xl text-left border border-slate-200 bg-slate-50 hover:bg-slate-100/80 hover:border-slate-300 transition-all cursor-pointer flex items-center justify-between group"
          >
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <Utensils className="w-4 h-4 text-emerald-600" />
                <p className="text-sm font-bold text-slate-800">Sơ Đồ & Danh Sách Bàn</p>
              </div>
              <p className="text-xs text-slate-500">
                {currentTables.length} bàn • {totalCapacity} chỗ ngồi
              </p>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('categories')}
            className="p-4 rounded-xl text-left border border-slate-200 bg-slate-50 hover:bg-slate-100/80 hover:border-slate-300 transition-all cursor-pointer flex items-center justify-between group"
          >
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-purple-600" />
                <p className="text-sm font-bold text-slate-800">Danh Mục Món Ăn</p>
              </div>
              <p className="text-xs text-slate-500">Phân loại món & thực đơn</p>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('foods')}
            className="p-4 rounded-xl text-left border border-slate-200 bg-slate-50 hover:bg-slate-100/80 hover:border-slate-300 transition-all cursor-pointer flex items-center justify-between group"
          >
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <Utensils className="w-4 h-4 text-amber-600" />
                <p className="text-sm font-bold text-slate-800">Danh Sách Món Ăn</p>
              </div>
              <p className="text-xs text-slate-500">Đơn giá, hình ảnh, trạng thái</p>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('combos')}
            className="p-4 rounded-xl text-left border border-slate-200 bg-slate-50 hover:bg-slate-100/80 hover:border-slate-300 transition-all cursor-pointer flex items-center justify-between group"
          >
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-rose-600" />
                <p className="text-sm font-bold text-slate-800">Combo & Chi Tiết Combo</p>
              </div>
              <p className="text-xs text-slate-500">Gói món ăn ưu đãi cho khách</p>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>

      {/* Interactive 2D Floor Plan Viewer */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        {/* Floor Selection Tabs */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto max-w-full pb-1 sm:pb-0">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider shrink-0 mr-1">
              Chọn Tầng:
            </span>
            {currentFloors.map((fl) => {
              const isActive = fl.id === activeFloorId;
              const floorTableCount = currentTables.filter((t) => t.floorId === fl.id).length;
              return (
                <button
                  key={fl.id}
                  type="button"
                  onClick={() => setActiveFloorId(fl.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span>{fl.name || `Tầng ${fl.index}`}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                      isActive ? 'bg-blue-500 text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {floorTableCount} bàn
                  </span>
                </button>
              );
            })}
          </div>

          <div className="text-xs text-slate-500 font-medium shrink-0 flex items-center gap-2">
            <span>
              Khu vực đang chọn:{' '}
              <strong className="text-slate-900">{activeFloorObj?.name || 'Tất cả tầng'}</strong>
            </span>
          </div>
        </div>

        {/* Live Table Map Canvas */}
        <div className="p-6">
          {selectedFloorTables.length === 0 ? (
            <div className="text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              <Utensils className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700">Chưa có bàn nào ở tầng này</p>
              <p className="text-xs text-slate-500 mt-1">Bấm "Thêm bàn mới" để tạo bàn cho tầng</p>
              <button
                type="button"
                onClick={() => onNavigateTab('tables')}
                className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-xs cursor-pointer inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm bàn ngay</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {selectedFloorTables.map((tbl) => {
                const badge = getStatusBadge(tbl.status);
                return (
                  <div
                    key={tbl.id}
                    className={`p-4 rounded-2xl border transition-all flex flex-col justify-between space-y-3 relative group bg-white ${
                      tbl.status === 'OCCUPIED'
                        ? 'border-rose-300 shadow-sm ring-2 ring-rose-500/10'
                        : tbl.status === 'EMPTY'
                        ? 'border-emerald-200 hover:border-emerald-400'
                        : tbl.status === 'RESERVED'
                        ? 'border-amber-200'
                        : tbl.status === 'DIRTY'
                        ? 'border-purple-200'
                        : 'border-slate-200 opacity-60'
                    }`}
                  >
                    {/* Top Row: Table Number & QR Code Button */}
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-black text-slate-900 tracking-tight">
                        {tbl.tableNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedQrTableId(tbl.id)}
                        title="Xem mã QR gọi món"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                      >
                        <QrCode className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Status Pill */}
                    <div className="flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${badge.dot}`} />
                      <span className="text-[11px] font-bold text-slate-700">
                        {badge.label}
                      </span>
                    </div>

                    {/* Capacity */}
                    <div className="text-[11px] text-slate-500 flex items-center gap-1 pt-1 border-t border-slate-100">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      <span>{tbl.maxPerson} chỗ ngồi</span>
                    </div>

                    {/* Quick Quick Change Status Dropdown on Hover / Click */}
                    <div className="pt-2">
                      <label className="text-[10px] text-slate-400 font-semibold block mb-0.5">
                        Đổi nhanh:
                      </label>
                      <select
                        value={tbl.status}
                        onChange={(e) =>
                          updateTableStatus(tbl.id, e.target.value as TableStatus)
                        }
                        className="w-full text-[10px] font-bold py-1 px-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500"
                      >
                        <option value="EMPTY">🟢 Bàn Trống</option>
                        <option value="OCCUPIED">🔴 Có Khách</option>
                        <option value="RESERVED">🟡 Đặt Trước</option>
                        <option value="DIRTY">🟣 Cần Dọn</option>
                        <option value="MAINTENANCE">⚪ Bảo Trì</option>
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* QR Code Modal Display */}
      {qrTableObj && (
        <QrCodeModal
          table={qrTableObj}
          restaurant={currentRestaurant}
          floor={floors.find((f) => f.id === qrTableObj.floorId)}
          isOpen={!!selectedQrTableId}
          onClose={() => setSelectedQrTableId(null)}
        />
      )}
    </div>
  );
};
