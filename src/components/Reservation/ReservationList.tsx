import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Clock,
  Phone,
  Search,
  Plus,
  CheckCircle2,
  XCircle,
  Building2,
  Users,
  Utensils,
  Layers,
  Printer,
  ChevronRight,
  RefreshCw,
  LayoutGrid,
  ListFilter,
} from 'lucide-react';
import { useReservation } from '../../context/ReservationContext';
import { useRestaurant } from '../../context/RestaurantContext';
import type { Reservation, ReserveStatus } from '../../types/reservation';
import { CreateReservationModal } from './CreateReservationModal';
import { ReservationDetailModal } from './ReservationDetailModal';
import { ReservationPrintModal } from './ReservationPrintModal';

export const ReservationList: React.FC = () => {
  const { reservations, updateReservationStatus, resetToDefaultData } = useReservation();
  const { restaurants, floors, tables, selectedRestaurantId, setSelectedRestaurantId } = useRestaurant();

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<ReserveStatus | 'ALL'>('ALL');
  const [selectedDateFilter, setSelectedDateFilter] = useState<'TODAY' | 'ALL'>('TODAY');
  const [selectedFloorId, setSelectedFloorId] = useState<number | 'ALL'>('ALL');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');

  // Modals State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedReservation, setSelectedReservation] = useState<Reservation | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [printReservation, setPrintReservation] = useState<Reservation | null>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  const todayStr = new Date().toISOString().split('T')[0];

  // Filtered Reservations
  const filteredReservations = useMemo(() => {
    return reservations.filter((r) => {
      // Restaurant filter
      if (selectedRestaurantId && r.restaurantId !== selectedRestaurantId) {
        return false;
      }

      // Floor filter
      if (selectedFloorId !== 'ALL' && r.floorId !== selectedFloorId) {
        return false;
      }

      // Status filter
      if (selectedStatus !== 'ALL' && r.status !== selectedStatus) {
        return false;
      }

      // Date filter
      if (selectedDateFilter === 'TODAY') {
        const checkinDateStr = r.checkin.split('T')[0];
        if (checkinDateStr !== todayStr) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const table = tables.find((t) => t.id === r.tableId);
        const matchName = r.customerName.toLowerCase().includes(query);
        const matchPhone = r.customerPhone.toLowerCase().includes(query);
        const matchTable = table?.tableNumber.toLowerCase().includes(query);
        const matchId = r.id.toString().includes(query);
        const matchEmp = r.employeeId?.toLowerCase().includes(query);

        if (!matchName && !matchPhone && !matchTable && !matchId && !matchEmp) {
          return false;
        }
      }

      return true;
    });
  }, [
    reservations,
    selectedRestaurantId,
    selectedFloorId,
    selectedStatus,
    selectedDateFilter,
    searchQuery,
    todayStr,
    tables,
  ]);

  // Metrics calculations
  const totalCount = filteredReservations.length;
  const confirmedCount = filteredReservations.filter((r) => r.status === 'CONFIRMED').length;
  const checkedInCount = filteredReservations.filter((r) => r.status === 'CHECKED_IN').length;
  const cancelledCount = filteredReservations.filter((r) => r.status === 'CANCELLED').length;

  const handleOpenDetail = (reservation: Reservation) => {
    setSelectedReservation(reservation);
    setIsDetailModalOpen(true);
  };

  const handleOpenPrint = (reservation: Reservation) => {
    setPrintReservation(reservation);
    setIsPrintModalOpen(true);
  };

  const handleQuickCheckin = (reservationId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    updateReservationStatus(reservationId, 'CHECKED_IN');
  };

  const handleQuickCancel = (reservationId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('Xác nhận hủy đặt bàn này?')) {
      updateReservationStatus(reservationId, 'CANCELLED');
    }
  };

  const formatTime = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return isoStr;
    }
  };

  const formatDate = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch {
      return isoStr;
    }
  };

  const currentFloors = floors.filter((f) => f.restaurantId === selectedRestaurantId);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Top Header Banner & Actions */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
            <Calendar className="w-3.5 h-3.5" />
            <span>Phân hệ Hệ thống & Vận hành</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <span>Quản Lý Lịch Đặt Bàn</span>
            <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-mono font-medium">
              ReserveEntity
            </span>
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl">
            Theo dõi, xác nhận check-in và quản lý danh sách khách đặt chỗ trước tại các cơ sở nhà hàng.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={resetToDefaultData}
            title="Khôi phục dữ liệu mẫu"
            className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-all shadow-sm shadow-blue-500/20 active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo Lịch Đặt Bàn</span>
          </button>
        </div>
      </div>

      {/* Overview Metric Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Metric */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Tổng Đặt Bàn
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 tracking-tight">{totalCount}</span>
            <span className="text-xs font-medium text-slate-500">lượt đặt</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Lịch trong bộ lọc hiện tại</p>
        </div>

        {/* Confirmed Metric */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/30 to-white shadow-2xs hover:border-amber-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">
              Chờ Check-in
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-amber-900 tracking-tight">{confirmedCount}</span>
            <span className="text-xs font-medium text-amber-700">CONFIRMED</span>
          </div>
          <p className="text-[11px] text-amber-700/80 mt-1">Đã xác nhận, chờ khách nhận bàn</p>
        </div>

        {/* Checked In Metric */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/30 to-white shadow-2xs hover:border-emerald-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
              Đã Check-in
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-900 tracking-tight">{checkedInCount}</span>
            <span className="text-xs font-medium text-emerald-700">CHECKED_IN</span>
          </div>
          <p className="text-[11px] text-emerald-700/80 mt-1">Khách đang có mặt tại bàn</p>
        </div>

        {/* Cancelled Metric */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-rose-200/80 bg-gradient-to-br from-rose-50/30 to-white shadow-2xs hover:border-rose-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-rose-800 uppercase tracking-wider">
              Đã Hủy Đặt
            </span>
            <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-rose-900 tracking-tight">{cancelledCount}</span>
            <span className="text-xs font-medium text-rose-700">CANCELLED</span>
          </div>
          <p className="text-[11px] text-rose-700/80 mt-1">Lịch bị hủy hoặc vắng mặt</p>
        </div>
      </div>

      {/* Control Toolbar & Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
        {/* Branch & View Mode Line */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          {/* Restaurant Selector */}
          <div className="flex items-center gap-2 overflow-x-auto py-1">
            <span className="text-xs font-bold text-slate-500 whitespace-nowrap flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
              <span>Cơ sở:</span>
            </span>
            {restaurants.map((res) => (
              <button
                key={res.id}
                type="button"
                onClick={() => {
                  setSelectedRestaurantId(res.id);
                  setSelectedFloorId('ALL');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  selectedRestaurantId === res.id
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {res.name}
              </button>
            ))}
          </div>

          {/* View Mode Toggle Switcher */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-start md:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ListFilter className="w-3.5 h-3.5" />
              <span>Danh sách</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'map'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Sơ đồ bàn đặt</span>
            </button>
          </div>
        </div>

        {/* Filter Inputs & Search Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
          {/* Search Box */}
          <div className="lg:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm theo tên khách, SĐT, số bàn, mã..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all"
            />
          </div>

          {/* Status Tabs */}
          <div className="lg:col-span-5 flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200/80 overflow-x-auto">
            {[
              { id: 'ALL', label: 'Tất cả' },
              { id: 'CONFIRMED', label: 'Chờ check-in' },
              { id: 'CHECKED_IN', label: 'Đã check-in' },
              { id: 'CANCELLED', label: 'Đã hủy' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setSelectedStatus(st.id as ReserveStatus | 'ALL')}
                className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-medium text-center transition-all whitespace-nowrap cursor-pointer ${
                  selectedStatus === st.id
                    ? 'bg-white text-slate-900 font-bold shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {/* Date Filter Dropdown */}
          <div className="lg:col-span-3 flex items-center gap-2">
            <select
              value={selectedDateFilter}
              onChange={(e) => setSelectedDateFilter(e.target.value as 'TODAY' | 'ALL')}
              className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
            >
              <option value="TODAY">Hôm nay ({todayStr})</option>
              <option value="ALL">Tất cả ngày</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main View Area */}
      {viewMode === 'list' ? (
        /* List View Table */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Mã / Khách Hàng</th>
                  <th className="py-3 px-4">Vị Trí Bàn</th>
                  <th className="py-3 px-4">Thời Gian Check-in</th>
                  <th className="py-3 px-4 text-center">Số Khách</th>
                  <th className="py-3 px-4">Ghi Chú</th>
                  <th className="py-3 px-4">Trạng Thái</th>
                  <th className="py-3 px-4 text-right">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredReservations.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      <div className="max-w-xs mx-auto space-y-2">
                        <Calendar className="w-8 h-8 text-slate-300 mx-auto" />
                        <p className="font-semibold text-slate-600">Không tìm thấy lịch đặt bàn nào</p>
                        <p className="text-[11px] text-slate-400"> Thử điều chỉnh từ khóa tìm kiếm hoặc chọn bộ lọc khác.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredReservations.map((r) => {
                    const floor = floors.find((f) => f.id === r.floorId);
                    const table = tables.find((t) => t.id === r.tableId);
                    const restaurant = restaurants.find((res) => res.id === r.restaurantId);

                    return (
                      <tr
                        key={r.id}
                        onClick={() => handleOpenDetail(r)}
                        className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                      >
                        {/* ID & Customer Info */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 font-bold flex items-center justify-center shrink-0 border border-blue-100">
                              #{r.id.toString().slice(-3)}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 truncate group-hover:text-blue-600 transition-colors">
                                {r.customerName}
                              </p>
                              <p className="text-[11px] text-slate-500 flex items-center gap-1 font-mono">
                                <Phone className="w-3 h-3 text-slate-400" />
                                <span>{r.customerPhone}</span>
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Table Location */}
                        <td className="py-3.5 px-4">
                          <div className="space-y-0.5">
                            <p className="font-bold text-slate-800 flex items-center gap-1.5">
                              <Utensils className="w-3.5 h-3.5 text-blue-600" />
                              <span>Bàn {table?.tableNumber || r.tableId}</span>
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {floor?.name || `Tầng ${r.floorId}`} • {restaurant?.name || ''}
                            </p>
                          </div>
                        </td>

                        {/* Checkin Time */}
                        <td className="py-3.5 px-4">
                          <div className="space-y-0.5">
                            <p className="font-bold text-blue-700 flex items-center gap-1 font-mono text-sm">
                              <Clock className="w-3.5 h-3.5 text-blue-500" />
                              <span>{formatTime(r.checkin)}</span>
                            </p>
                            <p className="text-[11px] text-slate-500 flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              <span>{formatDate(r.checkin)}</span>
                            </p>
                          </div>
                        </td>

                        {/* Guests */}
                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-bold text-xs">
                            <Users className="w-3.5 h-3.5 text-slate-500" />
                            <span>{r.numberOfGuests}</span>
                          </span>
                        </td>

                        {/* Note */}
                        <td className="py-3.5 px-4 max-w-xs">
                          <p className="text-slate-600 truncate text-[11px] italic" title={r.note}>
                            {r.note ? `"${r.note}"` : '—'}
                          </p>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4">
                          {r.status === 'CONFIRMED' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-semibold">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                              <span>Chờ check-in</span>
                            </span>
                          )}
                          {r.status === 'CHECKED_IN' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Đã nhận bàn</span>
                            </span>
                          )}
                          {r.status === 'CANCELLED' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-semibold">
                              <XCircle className="w-3.5 h-3.5 text-rose-600" />
                              <span>Đã hủy</span>
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {r.status === 'CONFIRMED' && (
                              <>
                                <button
                                  type="button"
                                  onClick={(e) => handleQuickCheckin(r.id, e)}
                                  title="Check-in Khách vào bàn"
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px] transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
                                >
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>Check-in</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => handleQuickCancel(r.id, e)}
                                  title="Hủy đặt bàn"
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                >
                                  <XCircle className="w-4 h-4" />
                                </button>
                              </>
                            )}

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenPrint(r);
                              }}
                              title="In phiếu xác nhận"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                              <Printer className="w-4 h-4" />
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenDetail(r);
                              }}
                              title="Xem chi tiết"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Floor Map View (`map`) */
        <div className="space-y-4">
          {/* Floor selector bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between gap-3 overflow-x-auto">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="text-xs font-bold text-slate-700 whitespace-nowrap">Chọn tầng:</span>
              <button
                type="button"
                onClick={() => setSelectedFloorId('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  selectedFloorId === 'ALL'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Tất cả các tầng
              </button>
              {currentFloors.map((fl) => (
                <button
                  key={fl.id}
                  type="button"
                  onClick={() => setSelectedFloorId(fl.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    selectedFloorId === fl.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {fl.name}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-500 font-medium shrink-0">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                <span>Bàn có lịch đặt (Reserved)</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                <span>Đang có khách (Occupied)</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span>Bàn trống (Empty)</span>
              </span>
            </div>
          </div>

          {/* Table Map Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {tables
              .filter(
                (t) =>
                  t.restaurantId === selectedRestaurantId &&
                  (selectedFloorId === 'ALL' || t.floorId === selectedFloorId)
              )
              .map((tbl) => {
                // Find active reservation for this table
                const tableRes = reservations.find(
                  (r) => r.tableId === tbl.id && r.status === 'CONFIRMED'
                );
                const floor = floors.find((f) => f.id === tbl.floorId);

                return (
                  <div
                    key={tbl.id}
                    className={`p-4 rounded-2xl border transition-all ${
                      tableRes
                        ? 'bg-amber-50/50 border-amber-300 shadow-sm'
                        : tbl.status === 'OCCUPIED'
                        ? 'bg-rose-50/40 border-rose-200'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs ${
                            tableRes
                              ? 'bg-amber-500 text-white'
                              : tbl.status === 'OCCUPIED'
                              ? 'bg-rose-600 text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {tbl.tableNumber}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900">Bàn {tbl.tableNumber}</p>
                          <p className="text-[10px] text-slate-500">{floor?.name}</p>
                        </div>
                      </div>

                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        {tbl.maxPerson} ghế
                      </span>
                    </div>

                    {tableRes ? (
                      <div className="mt-3 pt-3 border-t border-amber-200/80 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-amber-900 truncate">{tableRes.customerName}</span>
                          <span className="font-mono text-amber-700 font-bold">{formatTime(tableRes.checkin)}</span>
                        </div>
                        <p className="text-[11px] text-amber-800 flex items-center gap-1">
                          <Phone className="w-3 h-3 text-amber-600" />
                          <span>{tableRes.customerPhone} ({tableRes.numberOfGuests} khách)</span>
                        </p>
                        <button
                          type="button"
                          onClick={() => handleOpenDetail(tableRes)}
                          className="w-full py-1.5 bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs rounded-xl transition-colors cursor-pointer"
                        >
                          Xem Lịch Đặt
                        </button>
                      </div>
                    ) : (
                      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                        <span className="text-[11px] text-slate-400">Chưa có lịch hẹn</span>
                        <button
                          type="button"
                          onClick={() => {
                            setIsCreateModalOpen(true);
                          }}
                          className="text-xs text-blue-600 hover:text-blue-800 font-semibold cursor-pointer"
                        >
                          + Đặt bàn
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* Modals */}
      <CreateReservationModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />

      <ReservationDetailModal
        reservation={selectedReservation}
        isOpen={isDetailModalOpen}
        onClose={() => {
          setIsDetailModalOpen(false);
          setSelectedReservation(null);
        }}
        onPrint={(res) => {
          setPrintReservation(res);
          setIsPrintModalOpen(true);
        }}
      />

      <ReservationPrintModal
        reservation={printReservation}
        isOpen={isPrintModalOpen}
        onClose={() => {
          setIsPrintModalOpen(false);
          setPrintReservation(null);
        }}
      />
    </div>
  );
};
