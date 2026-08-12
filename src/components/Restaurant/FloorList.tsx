import React, { useState } from 'react';
import {
  Layers,
  Plus,
  Store,
  Utensils,
  Edit2,
  Trash2,
  X,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Users,
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import type { Floor, FloorStatus } from '../../types/restaurant';

export const FloorList: React.FC = () => {
  const {
    restaurants,
    selectedRestaurantId,
    setSelectedRestaurantId,
    addFloor,
    updateFloor,
    deleteFloor,
    getFloorsByRestaurant,
    getTablesByFloor,
  } = useRestaurant();

  const currentRestaurant =
    restaurants.find((r) => r.id === selectedRestaurantId) || restaurants[0];

  const currentFloors = currentRestaurant
    ? getFloorsByRestaurant(currentRestaurant.id)
    : [];

  // Modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingFloor, setEditingFloor] = useState<Floor | null>(null);
  const [deletingFloorId, setDeletingFloorId] = useState<number | null>(null);

  // Form State
  const [formData, setFormData] = useState<{
    restaurantId: number;
    index: number;
    name: string;
    status: FloorStatus;
  }>({
    restaurantId: selectedRestaurantId,
    index: currentFloors.length + 1,
    name: '',
    status: 'ACTIVE',
  });

  const handleOpenAddModal = () => {
    setFormData({
      restaurantId: selectedRestaurantId,
      index: currentFloors.length + 1,
      name: `Tầng ${currentFloors.length + 1}`,
      status: 'ACTIVE',
    });
    setIsAddModalOpen(true);
  };

  const handleOpenEditModal = (floor: Floor) => {
    setEditingFloor(floor);
    setFormData({
      restaurantId: floor.restaurantId,
      index: floor.index,
      name: floor.name || `Tầng ${floor.index}`,
      status: floor.status,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (editingFloor) {
      updateFloor(editingFloor.id, {
        restaurantId: formData.restaurantId,
        index: formData.index,
        name: formData.name,
        status: formData.status,
      });
      setEditingFloor(null);
    } else {
      addFloor({
        restaurantId: formData.restaurantId,
        index: formData.index,
        name: formData.name,
        status: formData.status,
      });
      setIsAddModalOpen(false);
    }
  };

  const getStatusBadge = (status: FloorStatus) => {
    switch (status) {
      case 'ACTIVE':
        return {
          label: 'Đang hoạt động',
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          icon: CheckCircle2,
        };
      case 'MAINTENANCE':
        return {
          label: 'Đang bảo trì',
          bg: 'bg-amber-50 text-amber-700 border-amber-200',
          icon: AlertTriangle,
        };
      case 'CLOSED':
        return {
          label: 'Tạm đóng cửa',
          bg: 'bg-rose-50 text-rose-700 border-rose-200',
          icon: XCircle,
        };
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold mb-1">
            <Layers className="w-3.5 h-3.5" />
            <span>Sơ Đồ Tầng & Khu Vực</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Quản Lý Tầng ({currentFloors.length} tầng/khu vực)
          </h2>
          <p className="text-sm text-slate-500">
            Phân chia mặt bằng, khu vực dịch vụ (Sảnh chính, VIP, Sân thượng) để quản lý sơ đồ bàn ăn.
          </p>
        </div>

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
            onClick={handleOpenAddModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-all shadow-sm cursor-pointer shrink-0 mt-3 sm:mt-0"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm tầng mới</span>
          </button>
        </div>
      </div>

      {/* Floors List Card Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {currentFloors.map((fl) => {
          const floorTables = getTablesByFloor(fl.id);
          const totalCapacity = floorTables.reduce((acc, t) => acc + t.maxPerson, 0);
          const statusObj = getStatusBadge(fl.status);
          const StatusIcon = statusObj.icon;

          return (
            <div
              key={fl.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden group"
            >
              <div className="p-6 space-y-4">
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-black text-lg shrink-0 border border-indigo-100">
                      T{fl.index}
                    </div>
                    <div>
                      <h3 className="font-bold text-base text-slate-900 group-hover:text-indigo-600 transition-colors">
                        {fl.name || `Tầng ${fl.index}`}
                      </h3>
                      <p className="text-[11px] text-slate-400 font-medium">
                        Thứ tự chỉ mục (index): {fl.index}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${statusObj.bg}`}
                  >
                    <StatusIcon className="w-3 h-3" />
                    <span>{statusObj.label}</span>
                  </span>
                </div>

                {/* Floor Statistics */}
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <p className="text-[10px] text-slate-400 font-semibold uppercase flex items-center gap-1">
                      <Utensils className="w-3.5 h-3.5 text-blue-600" />
                      <span>Tổng số bàn</span>
                    </p>
                    <p className="text-lg font-bold text-slate-900 mt-0.5">
                      {floorTables.length} bàn
                    </p>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <p className="text-[10px] text-slate-400 font-semibold uppercase flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Sức chứa</span>
                    </p>
                    <p className="text-lg font-bold text-slate-900 mt-0.5">
                      {totalCapacity} chỗ
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
                <span className="text-[11px] text-slate-500 font-medium flex items-center gap-1">
                  <Store className="w-3.5 h-3.5 text-slate-400" />
                  <span>{currentRestaurant?.name}</span>
                </span>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(fl)}
                    className="p-1.5 rounded-lg text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                    title="Chỉnh sửa thông tin tầng"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingFloorId(fl.id)}
                    className="p-1.5 rounded-lg text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    title="Xóa tầng"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {currentFloors.length === 0 && (
        <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-slate-300">
          <Layers className="w-12 h-12 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-700">Chưa có tầng nào ở chi nhánh này</p>
          <p className="text-xs text-slate-500 mt-1">Bấm "Thêm tầng mới" để tạo tầng đầu tiên</p>
        </div>
      )}

      {/* Add / Edit Floor Modal */}
      {(isAddModalOpen || editingFloor) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold text-base">
                {editingFloor ? 'Chỉnh Sửa Tầng' : 'Thêm Tầng / Khu Vực Mới'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEditingFloor(null);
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
                  onChange={(e) =>
                    setFormData({ ...formData, restaurantId: Number(e.target.value) })
                  }
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none cursor-pointer"
                >
                  {restaurants.map((res) => (
                    <option key={res.id} value={res.id}>
                      {res.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Thứ tự tầng (index) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formData.index}
                    onChange={(e) =>
                      setFormData({ ...formData, index: parseInt(e.target.value, 10) || 1 })
                    }
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tên hiển thị tầng / khu vực
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ví dụ: Tầng 1 - Sảnh chính"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Trạng thái khu vực
                </label>
                <select
                  value={formData.status}
                  onChange={(e) =>
                    setFormData({ ...formData, status: e.target.value as FloorStatus })
                  }
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none cursor-pointer"
                >
                  <option value="ACTIVE">Đang hoạt động (ACTIVE)</option>
                  <option value="MAINTENANCE">Đang bảo trì (MAINTENANCE)</option>
                  <option value="CLOSED">Tạm đóng cửa (CLOSED)</option>
                </select>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setEditingFloor(null);
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-100 cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-sm cursor-pointer"
                >
                  {editingFloor ? 'Cập nhật' : 'Thêm tầng'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Floor Confirmation Modal */}
      {deletingFloorId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl border border-slate-200 overflow-hidden p-6 space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">Xác nhận xóa tầng này?</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Xóa tầng sẽ đồng thời xóa toàn bộ các bàn ăn thuộc tầng này.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingFloorId(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-100 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteFloor(deletingFloorId);
                  setDeletingFloorId(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs shadow-sm cursor-pointer"
              >
                Xóa ngay
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
