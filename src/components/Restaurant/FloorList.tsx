import React, { useState, useEffect } from 'react';
import {
  Layers,
  Plus,
  Store,
  Utensils,
  Trash2,
  X,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Users,
  RefreshCw,
  Loader2,
  Calendar,
  AlertCircle,
  RotateCw,
  Lock,
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import type { Floor, FloorStatus } from '../../types/restaurant';

export const FloorList: React.FC = () => {
  const {
    restaurants,
    selectedRestaurantId,
    setSelectedRestaurantId,
    isFloorsLoading,
    createFloor,
    deleteFloor,
    reactivateFloor,
    refreshFloors,
    getFloorsByRestaurant,
    getTablesByFloor,
    apiNotice,
    apiError,
    clearApiNotice,
    clearApiError,
    refreshRestaurants,
  } = useRestaurant();

  useEffect(() => {
    refreshFloors();
    if (restaurants.length === 0) {
      refreshRestaurants();
    }
  }, [refreshFloors, refreshRestaurants, restaurants.length]);

  const currentRestaurant =
    restaurants.find((r) => r.id === selectedRestaurantId) || restaurants[0];

  const currentFloors = currentRestaurant
    ? getFloorsByRestaurant(currentRestaurant.id)
    : [];

  // Filter state
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  const filteredFloors = currentFloors.filter((fl) => {
    if (statusFilter === 'ALL') return true;
    return (fl.status || 'ACTIVE').toUpperCase() === statusFilter;
  });

  const activeCount = currentFloors.filter((f) => (f.status || 'ACTIVE').toUpperCase() === 'ACTIVE').length;
  const inactiveCount = currentFloors.filter((f) => (f.status || 'ACTIVE').toUpperCase() === 'INACTIVE').length;

  // Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [deletingFloor, setDeletingFloor] = useState<Floor | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Form State for FloorCreateRequest (index, restaurantId)
  const [formData, setFormData] = useState<{
    restaurantId: number;
    index: number;
  }>({
    restaurantId: selectedRestaurantId || (restaurants[0]?.id ?? 1),
    index: currentFloors.length > 0 ? Math.max(...currentFloors.map((f) => f.index)) + 1 : 1,
  });

  const handleOpenAddModal = () => {
    setFormError(null);
    const targetRestaurantId = selectedRestaurantId || (restaurants[0]?.id ?? 1);
    const existingFloors = getFloorsByRestaurant(targetRestaurantId);
    const nextIndex = existingFloors.length > 0 ? Math.max(...existingFloors.map((f) => f.index)) + 1 : 1;

    setFormData({
      restaurantId: targetRestaurantId,
      index: nextIndex,
    });
    setIsAddModalOpen(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (formData.index <= 0) {
      setFormError('Thứ tự tầng (index) phải lớn hơn hoặc bằng 1.');
      return;
    }

    if (!formData.restaurantId) {
      setFormError('Vui lòng chọn chi nhánh nhà hàng hợp lệ.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createFloor({
        index: Number(formData.index),
        restaurantId: Number(formData.restaurantId),
      });

      if (res.success) {
        setIsAddModalOpen(false);
      } else {
        setFormError(res.message || 'Không thể tạo tầng. Vui lòng thử lại.');
      }
    } catch (err: any) {
      setFormError(err?.message || 'Đã xảy ra lỗi khi tạo tầng.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingFloor) return;

    setIsSubmitting(true);
    try {
      const res = await deleteFloor(deletingFloor.restaurantId, deletingFloor.id);
      if (res.success) {
        setDeletingFloor(null);
      }
    } catch (err) {
      console.error('Delete floor failed:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status?: FloorStatus) => {
    const st = (status || 'ACTIVE').toUpperCase();
    switch (st) {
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
      case 'INACTIVE':
      case 'CLOSED':
      default:
        return {
          label: st === 'INACTIVE' ? 'Ngưng hoạt động' : 'Tạm đóng',
          bg: 'bg-rose-50 text-rose-700 border-rose-200',
          icon: XCircle,
        };
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Notifications */}
      {apiNotice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl flex items-center justify-between text-xs font-semibold animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{apiNotice}</span>
          </div>
          <button
            type="button"
            onClick={clearApiNotice}
            className="text-emerald-600 hover:text-emerald-900 cursor-pointer p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {apiError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl flex items-center justify-between text-xs font-semibold animate-in fade-in">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{apiError}</span>
          </div>
          <button
            type="button"
            onClick={clearApiError}
            className="text-rose-600 hover:text-rose-900 cursor-pointer p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold mb-1">
            <Layers className="w-3.5 h-3.5" />
            <span>Quản Lý Lầu / Tầng (Floor API)</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Danh Sách Tầng ({currentFloors.length} tầng)
          </h2>
          <p className="text-sm text-slate-500">
            Dữ liệu kết nối trực tiếp đến Spring Boot Floor Service qua API Gateway: <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded text-indigo-700 font-mono">/api/floor</code>
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0 flex-wrap">
          {/* Branch Switcher */}
          <div className="flex flex-col">
            <label className="text-[11px] text-slate-400 font-semibold uppercase">
              Chọn chi nhánh
            </label>
            <select
              value={selectedRestaurantId || ''}
              onChange={(e) => setSelectedRestaurantId(Number(e.target.value))}
              className="px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none cursor-pointer"
            >
              {restaurants.map((res) => (
                <option key={res.id} value={res.id}>
                  {res.name} (ID: #{res.id})
                </option>
              ))}
            </select>
          </div>

          {/* Refresh Button */}
          <button
            type="button"
            onClick={() => selectedRestaurantId && refreshFloors(selectedRestaurantId)}
            disabled={isFloorsLoading}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-all shadow-2xs cursor-pointer disabled:opacity-50 mt-3 sm:mt-0"
            title="Làm mới danh sách lầu từ Backend API"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFloorsLoading ? 'animate-spin text-indigo-600' : ''}`} />
            <span className="hidden sm:inline">Làm mới</span>
          </button>

          {/* Add Floor Button */}
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition-all shadow-sm cursor-pointer shrink-0 mt-3 sm:mt-0"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm tầng mới</span>
          </button>
        </div>
      </div>

      {/* Status Filter Bar */}
      <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-3 flex-wrap">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter('ALL')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              statusFilter === 'ALL'
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            Tất cả ({currentFloors.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('ACTIVE')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              statusFilter === 'ACTIVE'
                ? 'bg-emerald-600 text-white shadow-2xs'
                : 'bg-white border border-slate-200 text-emerald-700 hover:bg-emerald-50'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Hoạt động ({activeCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('INACTIVE')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              statusFilter === 'INACTIVE'
                ? 'bg-rose-600 text-white shadow-2xs'
                : 'bg-white border border-slate-200 text-rose-700 hover:bg-rose-50'
            }`}
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Ngưng hoạt động ({inactiveCount})</span>
          </button>
        </div>

        <p className="text-xs text-slate-400 font-medium hidden sm:block">
          Hiển thị {filteredFloors.length} / {currentFloors.length} tầng
        </p>
      </div>

      {/* Loading state indicator */}
      {isFloorsLoading && (
        <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-xl flex items-center justify-center gap-2 text-indigo-700 text-xs font-semibold">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Đang đồng bộ danh sách lầu từ Backend API Gateway...</span>
        </div>
      )}

      {/* Floors List Card Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredFloors.map((fl) => {
          const floorTables = getTablesByFloor(fl.id);
          const totalCapacity = floorTables.reduce((acc, t) => acc + (t.maxPerson || 0), 0);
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
                    <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-black text-lg shrink-0 border border-indigo-100 shadow-2xs">
                      T{fl.index}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-bold text-base text-slate-900 group-hover:text-indigo-600 transition-colors">
                          {fl.name || `Tầng ${fl.index}`}
                        </h3>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                          #{fl.id}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                        Chỉ mục backend: <code className="text-slate-600 font-semibold">index = {fl.index}</code>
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
                      <Utensils className="w-3.5 h-3.5 text-indigo-600" />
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

                {/* Timestamps if available */}
                {(fl.createdAt || fl.updatedAt) && (
                  <div className="text-[11px] text-slate-400 pt-1 flex items-center gap-1.5 border-t border-slate-100">
                    <Calendar className="w-3 h-3 text-slate-400" />
                    <span>
                      Tạo lúc:{' '}
                      <strong className="text-slate-600">
                        {fl.createdAt ? new Date(fl.createdAt).toLocaleDateString('vi-VN') : 'Mới tạo'}
                      </strong>
                    </span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
                <span className="text-[11px] text-slate-500 font-medium flex items-center gap-1">
                  <Store className="w-3.5 h-3.5 text-slate-400" />
                  <span>{currentRestaurant?.name}</span>
                </span>

                <div className="flex items-center gap-1">
                  {fl.status === 'INACTIVE' && (
                    <button
                      type="button"
                      onClick={() => reactivateFloor(fl.restaurantId, fl.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer border border-transparent hover:border-emerald-200"
                      title="Kích hoạt lại tầng này (ACTIVE)"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      <span className="text-[11px]">Kích hoạt</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setDeletingFloor(fl)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-rose-600 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer border border-transparent hover:border-rose-200"
                    title="Xóa / Tạm dừng tầng này"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span className="text-[11px]">Xóa</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredFloors.length === 0 && !isFloorsLoading && (
        <div className="text-center py-14 bg-white rounded-2xl border border-dashed border-slate-300">
          <Layers className="w-12 h-12 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-700">
            {currentFloors.length === 0
              ? 'Chưa có tầng nào tại chi nhánh này'
              : 'Không tìm thấy tầng nào theo bộ lọc'}
          </p>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            {currentFloors.length === 0
              ? `Chi nhánh ${currentRestaurant?.name || ''} chưa có dữ liệu tầng. Hãy thêm tầng đầu tiên để bắt đầu quản lý bàn ăn.`
              : `Không có tầng nào phù hợp với bộ lọc trạng thái "${statusFilter}".`}
          </p>
          {currentFloors.length === 0 ? (
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm tầng ngay</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs shadow-2xs cursor-pointer"
            >
              <span>Xem tất cả tầng</span>
            </button>
          )}
        </div>
      )}

      {/* Add Floor Modal (matching POST /api/floor with FloorCreateRequest: index, restaurantId) */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-400" />
                <h3 className="font-bold text-base">Thêm Tầng Mới</h3>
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
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Thuộc chi nhánh nhà hàng (restaurantId) *
                </label>
                <select
                  value={formData.restaurantId}
                  onChange={(e) => {
                    const newResId = Number(e.target.value);
                    const existingFloors = getFloorsByRestaurant(newResId);
                    const nextIndex = existingFloors.length > 0 ? Math.max(...existingFloors.map((f) => f.index || 0)) + 1 : 1;
                    setFormData({
                      restaurantId: newResId,
                      index: nextIndex,
                    });
                  }}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none cursor-pointer"
                >
                  {restaurants.map((res) => (
                    <option key={res.id} value={res.id}>
                      {res.name} (ID: #{res.id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-700">
                    Chỉ số thứ tự tầng (index) *
                  </label>
                  <span className="text-[10px] text-indigo-700 font-semibold bg-indigo-50 px-2 py-0.5 rounded-md flex items-center gap-1 border border-indigo-200">
                    <Lock className="w-3 h-3 text-indigo-600" />
                    Tự động tăng
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    readOnly
                    disabled
                    value={formData.index}
                    className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-300 rounded-xl text-xs font-bold text-slate-600 cursor-not-allowed select-none"
                  />
                  <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                </div>
                <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>Chỉ số tầng tự động tăng theo thứ tự cho chi nhánh này (không thể chỉnh sửa).</span>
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
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang lưu...</span>
                    </>
                  ) : (
                    <span>Tạo tầng</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Floor Confirmation Modal (matching DELETE /api/floor?restaurantId={restaurantId}&floorId={floorId}) */}
      {deletingFloor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl border border-slate-200 overflow-hidden p-6 space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">
                Xác nhận xóa Tầng {deletingFloor.index}?
              </h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                Hành động này sẽ gọi <code className="font-mono text-rose-600 bg-rose-50 px-1 py-0.5 rounded">DELETE /api/floor?restaurantId={deletingFloor.restaurantId}&floorId={deletingFloor.id}</code> và xóa toàn bộ các bàn ăn thuộc tầng này.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingFloor(null)}
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-100 cursor-pointer disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={isSubmitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs shadow-sm cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang xóa...</span>
                  </>
                ) : (
                  <span>Xóa ngay</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
