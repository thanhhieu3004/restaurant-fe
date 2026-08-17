import React, { useState, useEffect } from 'react';
import {
  Utensils,
  Plus,
  Search,
  Filter,
  Layers,
  QrCode,
  Eye,
  X,
  Users,
  LayoutGrid,
  List,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import type { TableEntity, TableStatus } from '../../types/restaurant';
import { QrCodeModal } from './QrCodeModal';
import { TableDetailModal } from './TableDetailModal';
import { TableReserveModal } from './TableReserveModal';
import { QrCodeLookupModal } from './QrCodeLookupModal';

export const TableList: React.FC = () => {
  const {
    restaurants,
    floors,
    tables,
    selectedRestaurantId,
    setSelectedRestaurantId,
    isTablesLoading,
    apiError,
    apiNotice,
    clearApiNotice,
    clearApiError,
    refreshTables,
    refreshFloors,
    refreshRestaurants,
    createTable,
    getFloorsByRestaurant,
    getTablesByRestaurant,
  } = useRestaurant();

  useEffect(() => {
    refreshTables();
    if (floors.length === 0) refreshFloors();
    if (restaurants.length === 0) refreshRestaurants();
  }, [refreshTables, refreshFloors, refreshRestaurants, floors.length, restaurants.length]);

  const currentRestaurant =
    restaurants.find((r) => r.id === selectedRestaurantId) || restaurants[0];

  const currentFloors = currentRestaurant
    ? getFloorsByRestaurant(currentRestaurant.id)
    : floors;

  const currentTables = currentRestaurant
    ? getTablesByRestaurant(currentRestaurant.id)
    : tables;

  // Filter States
  const [selectedFloorFilter, setSelectedFloorFilter] = useState<number | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<TableStatus | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'GRID' | 'LIST'>('GRID');

  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedDetailTableId, setSelectedDetailTableId] = useState<number | null>(null);
  const [selectedQrTable, setSelectedQrTable] = useState<TableEntity | null>(null);
  const [selectedReserveTable, setSelectedReserveTable] = useState<TableEntity | null>(null);
  const [isQrLookupOpen, setIsQrLookupOpen] = useState(false);

  // Form State for Creating Table (POST /restaurant/api/table)
  const [formFloorId, setFormFloorId] = useState<number>(0);
  const [formTableNumber, setFormTableNumber] = useState<string>('');
  const [formCapacity, setFormCapacity] = useState<number>(4);
  const [formQrCode, setFormQrCode] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleOpenAddModal = () => {
    const defaultFloorId = currentFloors[0]?.id || (floors[0]?.id ?? 0);
    const existingCount = currentTables.length + 1;
    setFormFloorId(defaultFloorId);
    setFormTableNumber(`B${existingCount < 10 ? '0' + existingCount : existingCount}`);
    setFormCapacity(4);
    setFormQrCode('');
    setFormError(null);
    setIsAddModalOpen(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formFloorId) {
      setFormError('Vui lòng chọn tầng cho bàn');
      return;
    }
    if (!formTableNumber.trim()) {
      setFormError('Vui lòng nhập số bàn (tableNumber)');
      return;
    }
    if (!formCapacity || formCapacity < 1) {
      setFormError('Sức chứa tối thiểu 1 người');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    const result = await createTable({
      floorId: formFloorId,
      tableNumber: formTableNumber.trim(),
      capacity: formCapacity,
      qrCode: formQrCode.trim() ? formQrCode.trim() : undefined,
    });

    setIsSubmitting(false);

    if (result.success) {
      setIsAddModalOpen(false);
    } else {
      setFormError(result.message || 'Không thể tạo bàn. Vui lòng thử lại.');
    }
  };

  // Filtered Table Logic
  const filteredTables = currentTables.filter((tbl) => {
    const matchesFloor =
      selectedFloorFilter === 'ALL' || tbl.floorId === selectedFloorFilter;
    const matchesStatus = statusFilter === 'ALL' || tbl.status === statusFilter;
    const matchesSearch =
      tbl.tableNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (tbl.qrCode && tbl.qrCode.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesFloor && matchesStatus && matchesSearch;
  });

  const getStatusBadge = (status?: TableStatus) => {
    switch (status) {
      case 'EMPTY':
        return {
          label: 'Bàn Trống',
          badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          dotClass: 'bg-emerald-500',
        };
      case 'OCCUPIED':
        return {
          label: 'Đang Có Khách',
          badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
          dotClass: 'bg-rose-500 animate-pulse',
        };
      case 'RESERVED':
        return {
          label: 'Đã Đặt Trước',
          badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
          dotClass: 'bg-amber-500',
        };
      case 'DIRTY':
        return {
          label: 'Cần Dọn Dẹp',
          badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
          dotClass: 'bg-purple-500',
        };
      case 'BLOCKED':
        return {
          label: 'Đang Khóa / Tạm Ngừng',
          badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
          dotClass: 'bg-slate-400',
        };
      default:
        return {
          label: status || 'Không xác định',
          badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
          dotClass: 'bg-slate-400',
        };
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Notifications */}
      {apiNotice && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-between text-xs font-semibold">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{apiNotice}</span>
          </div>
          <button
            type="button"
            onClick={clearApiNotice}
            className="text-emerald-700 hover:text-emerald-900 p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {apiError && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between text-xs font-semibold">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600" />
            <span>{apiError}</span>
          </div>
          <button
            type="button"
            onClick={clearApiError}
            className="text-rose-700 hover:text-rose-900 p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold mb-1">
            <Utensils className="w-3.5 h-3.5" />
            <span>Hệ Thống Bàn Ăn Backend Service</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <span>Quản Lý Bàn Ăn</span>
            <span className="text-sm font-semibold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
              {currentTables.length} bàn
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Dữ liệu đồng bộ trực tiếp từ API Gateway (`/restaurant/api/table`). Hỗ trợ thêm bàn mới, xem chi tiết và tạo mã QR gọi món tại bàn.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex flex-col">
            <label className="text-[10px] text-slate-400 font-semibold uppercase">
              Chi nhánh
            </label>
            <select
              value={selectedRestaurantId ?? ''}
              onChange={(e) => {
                setSelectedRestaurantId(Number(e.target.value));
                setSelectedFloorFilter('ALL');
              }}
              className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none cursor-pointer"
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
            onClick={() => refreshTables()}
            disabled={isTablesLoading}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-all shadow-2xs cursor-pointer shrink-0 disabled:opacity-50"
            title="Làm mới danh sách bàn từ máy chủ"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isTablesLoading ? 'animate-spin text-blue-600' : 'text-slate-500'}`} />
            <span>Làm mới</span>
          </button>

          <button
            type="button"
            onClick={() => setIsQrLookupOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-xs transition-all shadow-2xs cursor-pointer shrink-0"
            title="Tra cứu bàn theo mã QR (GET /restaurant/api/table/qrCode/{qrCode})"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Tra cứu QR</span>
          </button>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-all shadow-sm cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm bàn ăn</span>
          </button>
        </div>
      </div>

      {/* Search & Multi-Filter Controls Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Search Table Number */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm theo số bàn (ví dụ: T1-01, B01, VIP)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>

          {/* Floor Selector Filter */}
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={selectedFloorFilter}
              onChange={(e) =>
                setSelectedFloorFilter(
                  e.target.value === 'ALL' ? 'ALL' : Number(e.target.value)
                )
              }
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
            >
              <option value="ALL">Tất cả tầng ({currentFloors.length})</option>
              {currentFloors.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name || `Tầng ${f.index}`} (ID #{f.id})
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as TableStatus | 'ALL')
              }
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="EMPTY">🟢 Bàn Trống</option>
              <option value="OCCUPIED">🔴 Đang Có Khách</option>
              <option value="RESERVED">🟡 Đã Đặt Trước</option>
              <option value="DIRTY">🟣 Cần Dọn Dẹp</option>
              <option value="BLOCKED">⚪ Đang Khóa / Tạm Ngừng</option>
            </select>
          </div>

          {/* View Mode Toggle Switcher */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('GRID')}
              className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'GRID'
                  ? 'bg-white text-blue-600 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span className="hidden sm:inline">Sơ đồ 2D</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('LIST')}
              className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'LIST'
                  ? 'bg-white text-blue-600 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <List className="w-4 h-4" />
              <span className="hidden sm:inline">Danh sách</span>
            </button>
          </div>
        </div>
      </div>

      {/* Loading State */}
      {isTablesLoading && filteredTables.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-3">
          <RefreshCw className="w-8 h-8 animate-spin text-blue-600 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">Đang tải danh sách bàn từ Backend Service...</p>
        </div>
      ) : viewMode === 'GRID' ? (
        /* Grid Display */
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {filteredTables.map((tbl) => {
            const badge = getStatusBadge(tbl.status);
            const tableFloorObj = floors.find((f) => f.id === tbl.floorId);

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
                    : 'border-slate-200 opacity-80'
                }`}
              >
                {/* Header row */}
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xl font-black text-slate-900 tracking-tight">
                      {tbl.tableNumber}
                    </span>
                    <p className="text-[10px] text-slate-400 font-semibold truncate">
                      {tableFloorObj?.name || `Tầng #${tbl.floorId}`}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedQrTable(tbl)}
                    title="Xem mã QR gọi món từ Backend"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                  >
                    <QrCode className="w-4 h-4" />
                  </button>
                </div>

                {/* Status pill */}
                <div className="flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${badge.dotClass}`} />
                  <span className="text-[11px] font-bold text-slate-700">{badge.label}</span>
                </div>

                {/* Capacity & Details Button */}
                <div className="text-[11px] text-slate-500 flex items-center justify-between pt-1 border-t border-slate-100">
                  <span className="flex items-center gap-1 font-medium">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    <span>{tbl.maxPerson} chỗ</span>
                  </span>

                  <button
                    type="button"
                    onClick={() => setSelectedDetailTableId(tbl.id)}
                    className="inline-flex items-center gap-1 text-[11px] text-blue-600 hover:text-blue-800 font-semibold cursor-pointer"
                    title="Xem chi tiết bàn"
                  >
                    <Eye className="w-3 h-3" />
                    <span>Chi tiết</span>
                  </button>
                </div>

                {/* QR & Reserve Action buttons */}
                <div className="pt-1 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedQrTable(tbl)}
                    className="flex-1 py-1.5 px-2 bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 hover:border-blue-200 rounded-lg text-[11px] font-semibold transition-colors flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Mã QR</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedReserveTable(tbl)}
                    className="flex-1 py-1.5 px-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-[11px] font-semibold transition-colors flex items-center justify-center gap-1 cursor-pointer"
                    title="Đặt bàn trước (POST /restaurant/api/table/reserve)"
                  >
                    <Calendar className="w-3.5 h-3.5 text-amber-600" />
                    <span>Đặt bàn</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Detailed List / Table View */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-4">Mã số bàn</th>
                  <th className="py-3 px-4">Vị trí Tầng</th>
                  <th className="py-3 px-4">Sức chứa</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4">Mã QR Code</th>
                  <th className="py-3 px-4 text-right">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {filteredTables.map((tbl) => {
                  const tableFloorObj = floors.find((f) => f.id === tbl.floorId);
                  const badge = getStatusBadge(tbl.status);

                  return (
                    <tr key={tbl.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {tbl.tableNumber}
                        <span className="text-[10px] text-slate-400 font-normal ml-1.5">(ID #{tbl.id})</span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 font-medium">
                        {tableFloorObj?.name || `Tầng #${tbl.floorId}`}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-slate-400" />
                          <span>{tbl.maxPerson} khách</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${badge.badgeClass}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${badge.dotClass}`} />
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-slate-500 max-w-[180px] truncate">
                        {tbl.qrCode || `table-${tbl.floorId}-${tbl.tableNumber}`}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedDetailTableId(tbl.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-slate-500" />
                            <span>Chi tiết</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedQrTable(tbl)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold text-[11px] transition-colors cursor-pointer"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            <span>Mã QR</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedReserveTable(tbl)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200 font-semibold text-[11px] transition-colors cursor-pointer"
                            title="Đặt bàn trước"
                          >
                            <Calendar className="w-3.5 h-3.5 text-amber-600" />
                            <span>Đặt bàn</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {filteredTables.length === 0 && !isTablesLoading && (
        <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-slate-300">
          <Utensils className="w-12 h-12 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-700">Không tìm thấy bàn ăn phù hợp</p>
          <p className="text-xs text-slate-500 mt-1">
            Thử thay đổi bộ lọc tầng, trạng thái hoặc từ khóa tìm kiếm
          </p>
        </div>
      )}

      {/* Add Table Modal (POST /restaurant/api/table) */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-600/30 text-blue-400 flex items-center justify-center">
                  <Plus className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-base">Thêm Bàn Ăn Mới</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Thuộc tầng / khu vực (floorId) *
                </label>
                <select
                  value={formFloorId}
                  onChange={(e) => setFormFloorId(Number(e.target.value))}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none cursor-pointer"
                >
                  {floors.map((fl) => (
                    <option key={fl.id} value={fl.id}>
                      {fl.name || `Tầng ${fl.index}`} (Floor ID #{fl.id})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Số bàn (tableNumber) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ví dụ: T1-01, B01, VIP-01"
                    value={formTableNumber}
                    onChange={(e) => setFormTableNumber(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Sức chứa (capacity) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    required
                    value={formCapacity}
                    onChange={(e) => setFormCapacity(parseInt(e.target.value, 10) || 1)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Mã QR code tùy chỉnh (Tùy chọn)
                </label>
                <input
                  type="text"
                  placeholder="Để trống hệ thống sẽ tự sinh (ví dụ: table-1-01)"
                  value={formQrCode}
                  onChange={(e) => setFormQrCode(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none placeholder-slate-400"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Mã QR được dùng cho khách hàng quét bàn để tự động mở menu đặt món.
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-100 cursor-pointer disabled:opacity-50"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isSubmitting ? 'Đang tạo bàn...' : 'Thêm bàn mới'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Table Detail Modal (GET /restaurant/api/table/{id}) */}
      {selectedDetailTableId && (
        <TableDetailModal
          tableId={selectedDetailTableId}
          restaurant={currentRestaurant}
          floor={floors.find((f) => f.id === tables.find((t) => t.id === selectedDetailTableId)?.floorId)}
          isOpen={!!selectedDetailTableId}
          onClose={() => setSelectedDetailTableId(null)}
          onOpenQr={(tbl) => {
            setSelectedDetailTableId(null);
            setSelectedQrTable(tbl);
          }}
        />
      )}

      {/* QR Code Modal Display (GET /restaurant/api/table/qr/{tableId}) */}
      {selectedQrTable && (
        <QrCodeModal
          table={selectedQrTable}
          restaurant={currentRestaurant}
          floor={floors.find((f) => f.id === selectedQrTable.floorId)}
          isOpen={!!selectedQrTable}
          onClose={() => setSelectedQrTable(null)}
        />
      )}

      {/* Table Reserve Modal (POST /restaurant/api/table/reserve) */}
      {selectedReserveTable && (
        <TableReserveModal
          table={selectedReserveTable}
          restaurant={currentRestaurant}
          floor={floors.find((f) => f.id === selectedReserveTable.floorId)}
          isOpen={!!selectedReserveTable}
          onClose={() => setSelectedReserveTable(null)}
          onSuccess={() => {
            refreshTables();
          }}
        />
      )}

      {/* QR Code Lookup Modal (GET /restaurant/api/table/qrCode/{qrCode}) */}
      <QrCodeLookupModal
        isOpen={isQrLookupOpen}
        onClose={() => setIsQrLookupOpen(false)}
        onSelectTable={(tableDto) => {
          setIsQrLookupOpen(false);
          setSelectedDetailTableId(tableDto.id);
        }}
      />
    </div>
  );
};
