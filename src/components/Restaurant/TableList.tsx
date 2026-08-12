import React, { useState } from 'react';
import {
  Utensils,
  Plus,
  Search,
  Filter,
  Layers,
  QrCode,
  Edit2,
  Trash2,
  X,
  AlertTriangle,
  Users,
  LayoutGrid,
  List,
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import type { Table, TableStatus } from '../../types/restaurant';
import { QrCodeModal } from './QrCodeModal';

export const TableList: React.FC = () => {
  const {
    restaurants,
    floors,
    tables,
    selectedRestaurantId,
    setSelectedRestaurantId,
    addTable,
    updateTable,
    updateTableStatus,
    deleteTable,
    getFloorsByRestaurant,
    getTablesByRestaurant,
  } = useRestaurant();

  const currentRestaurant =
    restaurants.find((r) => r.id === selectedRestaurantId) || restaurants[0];

  const currentFloors = currentRestaurant
    ? getFloorsByRestaurant(currentRestaurant.id)
    : [];

  const currentTables = currentRestaurant
    ? getTablesByRestaurant(currentRestaurant.id)
    : [];

  // Filter States
  const [selectedFloorFilter, setSelectedFloorFilter] = useState<number | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<TableStatus | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'GRID' | 'LIST'>('GRID');

  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<Table | null>(null);
  const [deletingTableId, setDeletingTableId] = useState<number | null>(null);
  const [selectedQrTableId, setSelectedQrTableId] = useState<number | null>(null);

  // Form State
  const [formData, setFormData] = useState<{
    restaurantId: number;
    floorId: number;
    tableNumber: string;
    maxPerson: number;
    status: TableStatus;
  }>({
    restaurantId: selectedRestaurantId,
    floorId: currentFloors[0]?.id || 0,
    tableNumber: '',
    maxPerson: 4,
    status: 'EMPTY',
  });

  const handleOpenAddModal = () => {
    const nextFloorId = currentFloors[0]?.id || 0;
    const existingCount = currentTables.length + 1;
    setFormData({
      restaurantId: selectedRestaurantId,
      floorId: nextFloorId,
      tableNumber: `B${existingCount < 10 ? '0' + existingCount : existingCount}`,
      maxPerson: 4,
      status: 'EMPTY',
    });
    setIsAddModalOpen(true);
  };

  const handleOpenEditModal = (table: Table) => {
    setEditingTable(table);
    setFormData({
      restaurantId: table.restaurantId,
      floorId: table.floorId,
      tableNumber: table.tableNumber,
      maxPerson: table.maxPerson,
      status: table.status,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.tableNumber.trim()) return;

    if (editingTable) {
      updateTable(editingTable.id, formData);
      setEditingTable(null);
    } else {
      addTable(formData);
      setIsAddModalOpen(false);
    }
  };

  // Filtered Table Logic
  const filteredTables = currentTables.filter((tbl) => {
    const matchesFloor =
      selectedFloorFilter === 'ALL' || tbl.floorId === selectedFloorFilter;
    const matchesStatus = statusFilter === 'ALL' || tbl.status === statusFilter;
    const matchesSearch = tbl.tableNumber
      .toLowerCase()
      .includes(searchQuery.toLowerCase());

    return matchesFloor && matchesStatus && matchesSearch;
  });

  const getStatusBadge = (status: TableStatus) => {
    switch (status) {
      case 'EMPTY':
        return {
          label: 'Bàn Trống',
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          dot: 'bg-emerald-500',
        };
      case 'OCCUPIED':
        return {
          label: 'Đang Phục Vụ',
          bg: 'bg-rose-50 text-rose-700 border-rose-200',
          dot: 'bg-rose-500 animate-pulse',
        };
      case 'RESERVED':
        return {
          label: 'Đã Đặt Trước',
          bg: 'bg-amber-50 text-amber-700 border-amber-200',
          dot: 'bg-amber-500',
        };
      case 'DIRTY':
        return {
          label: 'Cần Dọn Dẹp',
          bg: 'bg-purple-50 text-purple-700 border-purple-200',
          dot: 'bg-purple-500',
        };
      case 'MAINTENANCE':
        return {
          label: 'Đang Bảo Trì',
          bg: 'bg-slate-100 text-slate-600 border-slate-200',
          dot: 'bg-slate-400',
        };
    }
  };

  const qrTableObj = tables.find((t) => t.id === selectedQrTableId);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold mb-1">
            <Utensils className="w-3.5 h-3.5" />
            <span>Sơ Đồ & Danh Sách Bàn Ăn</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Quản Lý Bàn Ăn ({currentTables.length} bàn)
          </h2>
          <p className="text-sm text-slate-500">
            Thiết lập mã số bàn, sức chứa ghế, mã QR gọi món tại bàn và cập nhật trạng thái phục vụ.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="flex flex-col">
            <label className="text-[11px] text-slate-400 font-semibold uppercase">
              Chọn chi nhánh
            </label>
            <select
              value={selectedRestaurantId}
              onChange={(e) => {
                setSelectedRestaurantId(Number(e.target.value));
                setSelectedFloorFilter('ALL');
              }}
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
            onClick={handleOpenAddModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-all shadow-sm cursor-pointer shrink-0 mt-3 sm:mt-0"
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
                  {f.name || `Tầng ${f.index}`}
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
              <option value="MAINTENANCE">⚪ Đang Bảo Trì</option>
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
              <span className="hidden sm:inline">Bảng chi tiết</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Tables Display */}
      {viewMode === 'GRID' ? (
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
                    : 'border-slate-200 opacity-60'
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
                    onClick={() => setSelectedQrTableId(tbl.id)}
                    title="Xem & Tải mã QR gọi món"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                  >
                    <QrCode className="w-4 h-4" />
                  </button>
                </div>

                {/* Status pill */}
                <div className="flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${badge.dot}`} />
                  <span className="text-[11px] font-bold text-slate-700">{badge.label}</span>
                </div>

                {/* Capacity */}
                <div className="text-[11px] text-slate-500 flex items-center justify-between pt-1 border-t border-slate-100">
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    <span>{tbl.maxPerson} chỗ</span>
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(tbl)}
                      className="p-1 text-slate-400 hover:text-blue-600 rounded"
                      title="Sửa bàn"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingTableId(tbl.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded"
                      title="Xóa bàn"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Quick Status Select */}
                <div>
                  <select
                    value={tbl.status}
                    onChange={(e) => updateTableStatus(tbl.id, e.target.value as TableStatus)}
                    className="w-full text-[10px] font-bold py-1 px-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="EMPTY">🟢 Bàn Trống</option>
                    <option value="OCCUPIED">🔴 Đang Có Khách</option>
                    <option value="RESERVED">🟡 Đã Đặt Trước</option>
                    <option value="DIRTY">🟣 Cần Dọn Dẹp</option>
                    <option value="MAINTENANCE">⚪ Đang Bảo Trì</option>
                  </select>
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
                  <th className="py-3 px-4">Mã QR Gọi món</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {filteredTables.map((tbl) => {
                  const tableFloorObj = floors.find((f) => f.id === tbl.floorId);

                  return (
                    <tr key={tbl.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {tbl.tableNumber}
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
                        <select
                          value={tbl.status}
                          onChange={(e) =>
                            updateTableStatus(tbl.id, e.target.value as TableStatus)
                          }
                          className="px-2.5 py-1 text-xs font-bold rounded-lg border border-slate-200 bg-slate-50 cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                          <option value="EMPTY">🟢 Bàn Trống</option>
                          <option value="OCCUPIED">🔴 Đang Có Khách</option>
                          <option value="RESERVED">🟡 Đã Đặt Trước</option>
                          <option value="DIRTY">🟣 Cần Dọn Dẹp</option>
                          <option value="MAINTENANCE">⚪ Đang Bảo Trì</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => setSelectedQrTableId(tbl.id)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold text-[11px] transition-colors cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          <span>Xem QR</span>
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(tbl)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                            title="Sửa bàn"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingTableId(tbl.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Xóa bàn"
                          >
                            <Trash2 className="w-4 h-4" />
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

      {filteredTables.length === 0 && (
        <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-slate-300">
          <Utensils className="w-12 h-12 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-700">Không tìm thấy bàn ăn phù hợp</p>
          <p className="text-xs text-slate-500 mt-1">
            Thử thay đổi bộ lọc tầng, trạng thái hoặc từ khóa số bàn
          </p>
        </div>
      )}

      {/* Add / Edit Table Modal */}
      {(isAddModalOpen || editingTable) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold text-base">
                {editingTable ? 'Chỉnh Sửa Thông Tin Bàn' : 'Thêm Bàn Ăn Mới'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEditingTable(null);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Thuộc chi nhánh nhà hàng
                </label>
                <select
                  value={formData.restaurantId}
                  onChange={(e) => {
                    const newResId = Number(e.target.value);
                    const resFloors = floors.filter((f) => f.restaurantId === newResId);
                    setFormData({
                      ...formData,
                      restaurantId: newResId,
                      floorId: resFloors[0]?.id || 0,
                    });
                  }}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none cursor-pointer"
                >
                  {restaurants.map((res) => (
                    <option key={res.id} value={res.id}>
                      {res.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Thuộc tầng / khu vực *
                </label>
                <select
                  value={formData.floorId}
                  onChange={(e) =>
                    setFormData({ ...formData, floorId: Number(e.target.value) })
                  }
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none cursor-pointer"
                >
                  {floors
                    .filter((f) => f.restaurantId === formData.restaurantId)
                    .map((fl) => (
                      <option key={fl.id} value={fl.id}>
                        {fl.name || `Tầng ${fl.index}`}
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Mã số bàn (tableNumber) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ví dụ: T1-01, B01, VIP-01"
                    value={formData.tableNumber}
                    onChange={(e) =>
                      setFormData({ ...formData, tableNumber: e.target.value })
                    }
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Sức chứa (maxPerson) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    required
                    value={formData.maxPerson}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        maxPerson: parseInt(e.target.value, 10) || 1,
                      })
                    }
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Trạng thái hiện tại
                </label>
                <select
                  value={formData.status}
                  onChange={(e) =>
                    setFormData({ ...formData, status: e.target.value as TableStatus })
                  }
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none cursor-pointer"
                >
                  <option value="EMPTY">🟢 Bàn Trống (EMPTY)</option>
                  <option value="OCCUPIED">🔴 Đang Có Khách (OCCUPIED)</option>
                  <option value="RESERVED">🟡 Đã Đặt Trước (RESERVED)</option>
                  <option value="DIRTY">🟣 Cần Dọn Dẹp (DIRTY)</option>
                  <option value="MAINTENANCE">⚪ Tạm Bảo Trì (MAINTENANCE)</option>
                </select>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setEditingTable(null);
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-100 cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-sm cursor-pointer"
                >
                  {editingTable ? 'Cập nhật' : 'Thêm bàn mới'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Table Modal */}
      {deletingTableId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl border border-slate-200 overflow-hidden p-6 space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">Xác nhận xóa bàn ăn?</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Thẻ QR tương ứng với bàn ăn này sẽ không còn hoạt động.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingTableId(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-100 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteTable(deletingTableId);
                  setDeletingTableId(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs shadow-sm cursor-pointer"
              >
                Xóa bàn
              </button>
            </div>
          </div>
        </div>
      )}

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
