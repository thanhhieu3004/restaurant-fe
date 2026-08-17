import React, { useState, useMemo, useEffect } from 'react';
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
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  AlertCircle,
  Eye,
  Trash2,
  CheckSquare,
  Square,
  MinusSquare,
  AlertTriangle,
} from 'lucide-react';
import { useReservation } from '../../context/ReservationContext';
import { useRestaurant } from '../../context/RestaurantContext';
import type { Reservation, ReserveStatus, ReserveEntity } from '../../types/reservation';
import { CreateReservationModal } from './CreateReservationModal';
import { ReservationDetailModal } from './ReservationDetailModal';

export const ReservationList: React.FC = () => {
  const {
    reservations,
    checkinReservation,
    cancelReservation,
    deleteCheckedInReservations,
    filterRestaurantId,
    setFilterRestaurantId,
    refresh,
    fetchReservations,
    isLoading,
    error,
  } = useReservation();

  const {
    restaurants,
    floors,
    tables,
    refreshRestaurants,
    refreshFloors,
    refreshTables,
  } = useRestaurant();

  // Load data on mount or when restaurant filter changes
  useEffect(() => {
    fetchReservations(filterRestaurantId);
    if (restaurants.length === 0) refreshRestaurants();
    if (floors.length === 0) refreshFloors();
    if (tables.length === 0) refreshTables();
  }, [fetchReservations, filterRestaurantId, refreshRestaurants, refreshFloors, refreshTables, restaurants.length, floors.length, tables.length]);

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<ReserveStatus | 'ALL'>('ALL');

  // Frontend Pagination State
  const [currentPage, setCurrentPage] = useState<number>(0);
  const [pageSize, setPageSize] = useState<number>(10);

  // Selection state for CHECKED_IN items
  const [selectedCheckinIds, setSelectedCheckinIds] = useState<number[]>([]);

  // Modals & Delete Confirmation State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedReservation, setSelectedReservation] = useState<Reservation | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const [deleteModalState, setDeleteModalState] = useState<{
    isOpen: boolean;
    idsToDelete: number[];
    isBulk: boolean;
  }>({
    isOpen: false,
    idsToDelete: [],
    isBulk: false,
  });
  const [isDeleting, setIsDeleting] = useState(false);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(0);
  }, [searchQuery, selectedStatus, filterRestaurantId]);

  // Clean up selected IDs that are no longer in the reservations list
  useEffect(() => {
    setSelectedCheckinIds((prev) =>
      prev.filter((id) =>
        reservations.some((r) => r.id === id && r.status === 'CHECKED_IN')
      )
    );
  }, [reservations]);

  // Active selected restaurant entity
  const activeRestaurant = restaurants.find((r) => r.id === filterRestaurantId);

  // Filtered Reservations based on Search & Status
  const filteredReservations = useMemo(() => {
    return reservations.filter((r) => {
      // Status filter
      if (selectedStatus !== 'ALL' && r.status !== selectedStatus) {
        return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const table = tables.find((t) => t.id === r.tableId);
        const matchName = r.customerName?.toLowerCase().includes(query);
        const matchPhone = r.customerPhone?.toLowerCase().includes(query);
        const matchTable = table?.tableNumber?.toLowerCase().includes(query);
        const matchId = r.id?.toString().includes(query);
        const matchEmp = r.employeeId?.toLowerCase().includes(query);

        if (!matchName && !matchPhone && !matchTable && !matchId && !matchEmp) {
          return false;
        }
      }

      return true;
    });
  }, [reservations, selectedStatus, searchQuery, tables]);

  // Frontend Pagination slicing
  const totalElements = filteredReservations.length;
  const totalPages = Math.max(1, Math.ceil(totalElements / pageSize));

  // Current page items
  const paginatedReservations = useMemo(() => {
    const startIndex = currentPage * pageSize;
    return filteredReservations.slice(startIndex, startIndex + pageSize);
  }, [filteredReservations, currentPage, pageSize]);

  // Checked-in reservations calculations
  const allCheckedInInFilter = useMemo(() => {
    return filteredReservations.filter((r) => r.status === 'CHECKED_IN');
  }, [filteredReservations]);

  const checkedInOnCurrentPage = useMemo(() => {
    return paginatedReservations.filter((r) => r.status === 'CHECKED_IN');
  }, [paginatedReservations]);

  // Master checkbox states for current page
  const isAllPageCheckedInSelected =
    checkedInOnCurrentPage.length > 0 &&
    checkedInOnCurrentPage.every((r) => selectedCheckinIds.includes(r.id));

  const isSomePageCheckedInSelected =
    checkedInOnCurrentPage.some((r) => selectedCheckinIds.includes(r.id)) &&
    !isAllPageCheckedInSelected;

  // Toggle selection for a single reservation
  const handleToggleSelectRow = (reservation: ReserveEntity, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (reservation.status !== 'CHECKED_IN') return;

    setSelectedCheckinIds((prev) =>
      prev.includes(reservation.id)
        ? prev.filter((id) => id !== reservation.id)
        : [...prev, reservation.id]
    );
  };

  // Toggle select all CHECKED_IN on current page
  const handleToggleSelectPage = () => {
    if (checkedInOnCurrentPage.length === 0) return;

    if (isAllPageCheckedInSelected) {
      // Deselect all on current page
      const pageIds = new Set(checkedInOnCurrentPage.map((r) => r.id));
      setSelectedCheckinIds((prev) => prev.filter((id) => !pageIds.has(id)));
    } else {
      // Select all on current page
      const newIds = new Set([
        ...selectedCheckinIds,
        ...checkedInOnCurrentPage.map((r) => r.id),
      ]);
      setSelectedCheckinIds(Array.from(newIds));
    }
  };

  // Select all CHECKED_IN in the entire filtered list
  const handleSelectAllCheckedIn = () => {
    const allIds = allCheckedInInFilter.map((r) => r.id);
    setSelectedCheckinIds(allIds);
  };

  // Clear all selections
  const handleClearSelection = () => {
    setSelectedCheckinIds([]);
  };

  // Trigger Delete confirmation modal
  const handlePromptDeleteSelected = () => {
    if (selectedCheckinIds.length === 0) return;
    setDeleteModalState({
      isOpen: true,
      idsToDelete: selectedCheckinIds,
      isBulk: true,
    });
  };

  const handlePromptDeleteSingle = (reservation: ReserveEntity, e: React.MouseEvent) => {
    e.stopPropagation();
    if (reservation.status !== 'CHECKED_IN') return;
    setDeleteModalState({
      isOpen: true,
      idsToDelete: [reservation.id],
      isBulk: false,
    });
  };

  // Execute DELETE /reservation/api/reservation/reserve/checkin
  const handleConfirmDelete = async () => {
    const ids = deleteModalState.idsToDelete;
    if (ids.length === 0) return;

    setIsDeleting(true);
    try {
      await deleteCheckedInReservations(ids);
      setSelectedCheckinIds((prev) => prev.filter((id) => !ids.includes(id)));
      setDeleteModalState({ isOpen: false, idsToDelete: [], isBulk: false });
      setActionSuccessMessage(
        `Đã xóa thành công ${ids.length} lịch đặt bàn đã check-in (Mã: ${ids.join(', ')})!`
      );
      setTimeout(() => setActionSuccessMessage(null), 5000);
    } catch (err: any) {
      alert(err?.message || 'Lỗi khi xóa các lịch đặt bàn đã check-in');
    } finally {
      setIsDeleting(false);
    }
  };

  // Metrics calculations
  const confirmedCount = reservations.filter((r) => r.status === 'CONFIRMED').length;
  const checkedInCount = reservations.filter((r) => r.status === 'CHECKED_IN').length;
  const cancelledCount = reservations.filter((r) => r.status === 'CANCELLED').length;

  const handleOpenDetail = (reservation: Reservation) => {
    setSelectedReservation(reservation);
    setIsDetailModalOpen(true);
  };

  const handleQuickCheckin = async (reservationId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await checkinReservation(reservationId);
    } catch (err: any) {
      alert(err?.message || 'Lỗi khi check-in lịch đặt');
    }
  };

  const handleQuickCancel = async (reservationId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('Xác nhận hủy đặt bàn này?')) {
      try {
        await cancelReservation(reservationId);
      } catch (err: any) {
        alert(err?.message || 'Lỗi khi hủy lịch đặt');
      }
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
            Lấy toàn bộ danh sách lịch đặt bàn từ API, phân trang ở Frontend, hỗ trợ chọn và xóa các lịch đã check-in qua API <code className="bg-slate-100 px-1 py-0.5 rounded text-rose-600 font-mono">@DeleteMapping("/reserve/checkin")</code>.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => refresh()}
            disabled={isLoading}
            title="Làm mới danh sách đặt bàn từ API"
            className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5 text-xs font-semibold"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-blue-600' : ''}`} />
            <span className="hidden sm:inline">Làm mới</span>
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

      {/* Action Success Toast Alert */}
      {actionSuccessMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-800 flex items-center justify-between gap-3 shadow-sm animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-semibold">{actionSuccessMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionSuccessMessage(null)}
            className="text-emerald-600 hover:text-emerald-900 font-bold text-xs"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => refresh()}
            className="px-3 py-1 bg-white border border-rose-300 text-rose-700 rounded-lg font-bold hover:bg-rose-100 transition-colors cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      )}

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
            <span className="text-2xl font-bold text-slate-900 tracking-tight">
              {reservations.length}
            </span>
            <span className="text-xs font-medium text-slate-500">lượt đặt</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Toàn bộ danh sách từ API</p>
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

        {/* Checked In Metric (With Bulk Action Hint) */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/30 to-white shadow-2xs hover:border-emerald-300 transition-all relative overflow-hidden">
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
          <div className="mt-2 flex items-center justify-between text-[11px] text-emerald-700 font-medium">
            <span>Cho phép chọn & xóa</span>
            {checkedInCount > 0 && (
              <button
                type="button"
                onClick={handleSelectAllCheckedIn}
                className="underline hover:text-emerald-900 cursor-pointer font-bold"
              >
                Chọn tất cả ({checkedInCount})
              </button>
            )}
          </div>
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

      {/* Bulk Delete Bar for Selected CHECKED_IN Reservations */}
      {selectedCheckinIds.length > 0 && (
        <div className="p-4 bg-rose-50 border-2 border-rose-300 rounded-2xl shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in duration-200">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center font-bold shadow-xs">
              <Trash2 className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-rose-950">
                Đã chọn <span className="underline decoration-rose-500 font-extrabold text-rose-600 text-sm">{selectedCheckinIds.length}</span> lịch đặt bàn đã CHECK-IN
              </p>
              <p className="text-[11px] text-rose-700">
                Mã đặt bàn: <strong className="font-mono">{selectedCheckinIds.slice(0, 10).join(', ')}{selectedCheckinIds.length > 10 ? ` ... (+${selectedCheckinIds.length - 10} khác)` : ''}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <button
              type="button"
              onClick={handleClearSelection}
              className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              Bỏ chọn
            </button>
            <button
              type="button"
              onClick={handlePromptDeleteSelected}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-sm flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Xóa {selectedCheckinIds.length} Lịch Đã Chọn</span>
            </button>
          </div>
        </div>
      )}

      {/* Control Toolbar & Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
        {/* Branch / Restaurant Selection Filter (Backend API: GET /reservation/api/reservation/restaurant/{restaurantId}) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2 overflow-x-auto">
            <span className="text-xs font-bold text-slate-500 whitespace-nowrap flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
              <span>Xem theo nhà hàng:</span>
            </span>
            <button
              type="button"
              onClick={() => setFilterRestaurantId(null)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                filterRestaurantId === null
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              Tất cả nhà hàng
            </button>
            {restaurants.map((res) => (
              <button
                key={res.id}
                type="button"
                onClick={() => setFilterRestaurantId(res.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  filterRestaurantId === res.id
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {res.name}
              </button>
            ))}
          </div>

          {activeRestaurant && (
            <div className="text-[11px] text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200 shrink-0 font-medium flex items-center gap-1.5">
              <span>Đang lọc theo:</span>
              <strong className="text-blue-900">{activeRestaurant.name}</strong>
              <span className="text-blue-400 font-mono">(ID: {activeRestaurant.id})</span>
            </div>
          )}
        </div>

        {/* Filter Inputs & Search Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
          {/* Search Box */}
          <div className="lg:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm theo tên khách, SĐT, số bàn, mã ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all"
            />
          </div>

          {/* Status Tabs */}
          <div className="lg:col-span-6 flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200/80 overflow-x-auto">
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
        </div>
      </div>

      {/* Main Reservation Table with Selection Checkboxes */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                {/* Select Checkbox Column */}
                <th className="py-3 px-3 w-10 text-center">
                  <button
                    type="button"
                    onClick={handleToggleSelectPage}
                    disabled={checkedInOnCurrentPage.length === 0}
                    title={
                      checkedInOnCurrentPage.length === 0
                        ? 'Không có lịch CHECKED_IN nào trên trang này'
                        : isAllPageCheckedInSelected
                        ? 'Bỏ chọn tất cả đã check-in trên trang này'
                        : 'Chọn tất cả đã check-in trên trang này'
                    }
                    className="p-1 rounded hover:bg-slate-200 text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer inline-flex items-center justify-center"
                  >
                    {isAllPageCheckedInSelected ? (
                      <CheckSquare className="w-4 h-4 text-blue-600" />
                    ) : isSomePageCheckedInSelected ? (
                      <MinusSquare className="w-4 h-4 text-blue-600" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400" />
                    )}
                  </button>
                </th>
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
              {paginatedReservations.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <div className="max-w-xs mx-auto space-y-2">
                      <Calendar className="w-8 h-8 text-slate-300 mx-auto" />
                      <p className="font-semibold text-slate-600">
                        {isLoading ? 'Đang tải danh sách đặt bàn...' : 'Không có lịch đặt bàn nào'}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {isLoading
                          ? 'Vui lòng chờ...'
                          : 'Bấm "Tạo Lịch Đặt Bàn" để thêm mới hoặc làm mới dữ liệu từ API.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedReservations.map((r) => {
                  const floor = floors.find((f) => f.id === r.floorId);
                  const table = tables.find((t) => t.id === r.tableId);
                  const restaurant = restaurants.find((res) => res.id === r.restaurantId);
                  const isCheckedIn = r.status === 'CHECKED_IN';
                  const isSelected = selectedCheckinIds.includes(r.id);

                  return (
                    <tr
                      key={r.id}
                      onClick={() => handleOpenDetail(r)}
                      className={`transition-colors cursor-pointer group ${
                        isSelected
                          ? 'bg-rose-50/50 hover:bg-rose-50'
                          : 'hover:bg-slate-50/80'
                      }`}
                    >
                      {/* Checkbox for CHECKED_IN items */}
                      <td
                        className="py-3.5 px-3 text-center"
                        onClick={(e) => {
                          if (isCheckedIn) {
                            handleToggleSelectRow(r, e);
                          }
                        }}
                      >
                        {isCheckedIn ? (
                          <button
                            type="button"
                            onClick={(e) => handleToggleSelectRow(r, e)}
                            title={isSelected ? 'Bỏ chọn' : 'Chọn để xóa'}
                            className="p-1 rounded hover:bg-slate-200 transition-colors cursor-pointer inline-flex items-center justify-center"
                          >
                            {isSelected ? (
                              <CheckSquare className="w-4 h-4 text-rose-600" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400 group-hover:text-slate-600" />
                            )}
                          </button>
                        ) : (
                          <span
                            title="Chỉ xóa được lịch đã check-in"
                            className="text-slate-200 text-[10px] select-none block"
                          >
                            —
                          </span>
                        )}
                      </td>

                      {/* ID & Customer Info */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-8 h-8 rounded-lg font-bold flex items-center justify-center shrink-0 border ${
                              isCheckedIn
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-blue-50 text-blue-700 border-blue-100'
                            }`}
                          >
                            #{r.id}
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
                            {floor?.name || `Tầng ${r.floorId}`} {restaurant?.name ? `• ${restaurant.name}` : ''}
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
                                title="Check-in Khách vào bàn (POST /api/reservation/checkin/{id})"
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px] transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Check-in</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => handleQuickCancel(r.id, e)}
                                title="Hủy đặt bàn (POST /api/reservation/cancel/{id})"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            </>
                          )}

                          {isCheckedIn && (
                            <button
                              type="button"
                              onClick={(e) => handlePromptDeleteSingle(r, e)}
                              title="Xóa lịch đã check-in (DELETE /api/reservation/reserve/checkin)"
                              className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenDetail(r);
                            }}
                            title="Xem chi tiết (GET /api/reservation/{id})"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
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

        {/* Frontend Pagination Controls */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs text-slate-600 flex-wrap">
            <span>
              Trang <strong className="text-slate-900">{currentPage + 1}</strong> / <strong className="text-slate-900">{totalPages}</strong>
            </span>
            <span className="text-slate-300">|</span>
            <span>
              Hiển thị <strong className="text-blue-700">{paginatedReservations.length}</strong> / <strong className="text-slate-900">{totalElements}</strong> kết quả
            </span>
            <span className="text-slate-300">|</span>
            <div className="flex items-center gap-1.5">
              <span>Hiển thị:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(0);
                }}
                className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-800 font-semibold focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value={5}>5 / trang</option>
                <option value={10}>10 / trang</option>
                <option value={20}>20 / trang</option>
                <option value={50}>50 / trang</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
              disabled={currentPage <= 0 || isLoading}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-slate-700 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Trang trước</span>
            </button>

            <div className="hidden sm:flex items-center gap-1">
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum = i;
                if (totalPages > 5) {
                  if (currentPage > 2) {
                    pageNum = Math.min(currentPage - 2 + i, totalPages - 1);
                  }
                }
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setCurrentPage(pageNum)}
                    className={`w-8 h-8 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      currentPage === pageNum
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {pageNum + 1}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={currentPage >= totalPages - 1 || totalPages <= 1 || isLoading}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-slate-700 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <span>Trang sau</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Modal for Delete Checked-in Reservations */}
      {deleteModalState.isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-6 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-xs">
                <Trash2 className="w-6 h-6" />
              </div>

              <div className="text-center space-y-1.5">
                <h3 className="text-lg font-bold text-slate-900">
                  Xác nhận xóa lịch đặt bàn đã Check-in
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Bạn có chắc chắn muốn xóa{' '}
                  <strong className="text-rose-600">
                    {deleteModalState.idsToDelete.length} lịch đặt bàn
                  </strong>{' '}
                  đã hoàn tất check-in không?
                </p>
              </div>

              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs space-y-1.5">
                <div className="flex justify-between items-center text-slate-500">
                  <span>API Endpoint:</span>
                  <code className="text-rose-700 font-bold bg-white px-1.5 py-0.5 rounded border border-slate-200">
                    DELETE /reserve/checkin
                  </code>
                </div>
                <div className="flex justify-between items-center text-slate-500">
                  <span>Danh sách ID:</span>
                  <strong className="text-slate-800 font-mono">
                    [{deleteModalState.idsToDelete.join(', ')}]
                  </strong>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-[11px] text-amber-700 bg-amber-50 p-2.5 rounded-xl border border-amber-200">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                <span>Hành động này sẽ xóa vĩnh viễn các bản ghi đã chọn khỏi cơ sở dữ liệu.</span>
              </div>
            </div>

            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() =>
                  setDeleteModalState({ isOpen: false, idsToDelete: [], isBulk: false })
                }
                disabled={isDeleting}
                className="px-4 py-2 bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-xl text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDeleting ? 'Đang xóa...' : 'Xác Nhận Xóa'}</span>
              </button>
            </div>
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
      />
    </div>
  );
};
