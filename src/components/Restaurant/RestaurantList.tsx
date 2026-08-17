import React, { useState, useEffect } from 'react';
import {
  Store,
  Plus,
  Search,
  MapPin,
  Phone,
  Layers,
  Utensils,
  Edit2,
  Trash2,
  X,
  CheckCircle2,
  XCircle,
  Filter,
  Building2,
  Clock,
  RefreshCw,
  Eye,
  Sparkles,
  LayoutGrid,
  List as ListIcon,
  AlertCircle,
  Radio,
  RotateCw,
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import type { RestaurantStatus } from '../../types/restaurant';
import { RestaurantDetailModal } from './RestaurantDetailModal';
import type { RestaurantEntity } from '../../services/restaurantApi';


export const RestaurantList: React.FC = () => {
  const {
    restaurants,
    selectedRestaurantId,
    setSelectedRestaurantId,
    createRestaurant,
    updateRestaurant,
    deleteRestaurant,
    reactivateRestaurant,
    refreshRestaurants,
    isSyncing,
    isApiConnected,
    apiNotice,
    apiError,
    clearApiNotice,
    clearApiError,
    getFloorsByRestaurant,
    getTablesByRestaurant,
  } = useRestaurant();

  useEffect(() => {
    refreshRestaurants();
  }, [refreshRestaurants]);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | RestaurantStatus>('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingRestaurant, setEditingRestaurant] = useState<RestaurantEntity | null>(null);
  const [deletingRestaurant, setDeletingRestaurant] = useState<RestaurantEntity | null>(null);
  const [activatingRestaurant, setActivatingRestaurant] = useState<RestaurantEntity | null>(null);
  const [viewingRestaurantId, setViewingRestaurantId] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Form State matching RestaurantCreateRequest & RestaurantUpdateRequest
  const [formData, setFormData] = useState<{
    name: string;
    address: string;
    phone: string;
  }>({
    name: '',
    address: '',
    phone: '',
  });

  const [formErrors, setFormErrors] = useState<{
    name?: string;
    address?: string;
    phone?: string;
  }>({});

  const handleOpenAddModal = () => {
    setFormData({
      name: '',
      address: '',
      phone: '',
    });
    setFormErrors({});
    setIsAddModalOpen(true);
  };

  const handleOpenEditModal = (restaurant: RestaurantEntity) => {
    setEditingRestaurant(restaurant);
    setFormData({
      name: restaurant.name,
      address: restaurant.address,
      phone: restaurant.phone,
    });
    setFormErrors({});
  };

  const validateForm = () => {
    const errors: { name?: string; address?: string; phone?: string } = {};
    if (!formData.name.trim()) {
      errors.name = 'Vui lòng nhập tên nhà hàng';
    }
    if (!formData.address.trim()) {
      errors.address = 'Vui lòng nhập địa chỉ cơ sở';
    }
    if (!formData.phone.trim()) {
      errors.phone = 'Vui lòng nhập số điện thoại liên hệ';
    } else if (formData.phone.trim().length < 8) {
      errors.phone = 'Số điện thoại không hợp lệ (tối thiểu 8 ký tự)';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      if (editingRestaurant) {
        const res = await updateRestaurant(editingRestaurant.id, {
          name: formData.name,
          address: formData.address,
          phone: formData.phone,
        });
        if (res.success) {
          setEditingRestaurant(null);
        }
      } else {
        const res = await createRestaurant({
          name: formData.name,
          address: formData.address,
          phone: formData.phone,
        });
        if (res.success) {
          setIsAddModalOpen(false);
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingRestaurant) return;
    setIsSubmitting(true);
    try {
      const res = await deleteRestaurant(deletingRestaurant.id);
      if (res.success) {
        setDeletingRestaurant(null);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmActivate = async () => {
    if (!activatingRestaurant) return;
    setIsSubmitting(true);
    try {
      const res = await reactivateRestaurant(activatingRestaurant.id);
      if (res.success) {
        setActivatingRestaurant(null);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtered Restaurants
  const filteredRestaurants = restaurants.filter((r) => {
    const query = searchQuery.toLowerCase().trim();
    const matchesSearch =
      query === '' ||
      r.name.toLowerCase().includes(query) ||
      r.address.toLowerCase().includes(query) ||
      r.phone.includes(query) ||
      r.id.toString().includes(query);

    const matchesStatus =
      statusFilter === 'ALL'
        ? true
        : r.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status?: RestaurantStatus | string) => {
    switch (status) {
      case 'ACTIVE':
        return {
          label: 'Đang hoạt động',
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          icon: CheckCircle2,
        };
      case 'INACTIVE':
        return {
          label: 'Tạm đóng cửa',
          bg: 'bg-rose-50 text-rose-700 border-rose-200',
          icon: XCircle,
        };
      default:
        return {
          label: status || 'Chưa xác định',
          bg: 'bg-slate-50 text-slate-700 border-slate-200',
          icon: AlertCircle,
        };
    }
  };

  // Stats calculation
  const totalCount = restaurants.length;
  const activeCount = restaurants.filter((r) => r.status === 'ACTIVE').length;
  const inactiveCount = restaurants.filter((r) => r.status === 'INACTIVE').length;

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Toast Notice Banner */}
      {apiNotice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-2xl flex items-center justify-between text-xs font-semibold animate-in fade-in shadow-2xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{apiNotice}</span>
          </div>
          <button
            type="button"
            onClick={clearApiNotice}
            className="p-1 text-emerald-600 hover:text-emerald-900 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Error Alert Banner */}
      {apiError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-2xl flex items-center justify-between text-xs font-semibold animate-in fade-in shadow-2xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{apiError}</span>
          </div>
          <button
            type="button"
            onClick={clearApiError}
            className="p-1 text-rose-600 hover:text-rose-900 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Header & Action Controls */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-bold border border-blue-100">
              <Building2 className="w-3.5 h-3.5" />
              <span>Quản trị cơ sở & chuỗi nhà hàng</span>
            </div>

            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                isApiConnected
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}
            >
              <Radio className="w-3 h-3 animate-pulse" />
              <span>{isApiConnected ? 'API Gateway: Online (8087)' : 'Chế độ Cục bộ'}</span>
            </span>
          </div>

          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            Danh Sách Nhà Hàng
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl">
            Quản lý thông tin chi nhánh, địa chỉ, hotline và cấu hình trạng thái hoạt động kết nối qua REST API Spring Boot.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => refreshRestaurants()}
            disabled={isSyncing}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-colors shadow-2xs cursor-pointer disabled:opacity-60"
            title="Tải lại danh sách từ backend API"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${isSyncing ? 'animate-spin text-blue-600' : ''}`} />
            <span>{isSyncing ? 'Đang đồng bộ...' : 'Làm mới API'}</span>
          </button>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-all shadow-sm shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm nhà hàng mới</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div
          onClick={() => setStatusFilter('ALL')}
          className={`p-5 rounded-xl border transition-all cursor-pointer ${
            statusFilter === 'ALL'
              ? 'bg-blue-50/60 border-blue-300 ring-2 ring-blue-500/20'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">Tổng số chi nhánh</span>
            <Store className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{totalCount}</p>
          <p className="text-[11px] text-slate-500 mt-1">Toàn bộ cơ sở trong hệ thống</p>
        </div>

        <div
          onClick={() => setStatusFilter('ACTIVE')}
          className={`p-5 rounded-xl border transition-all cursor-pointer ${
            statusFilter === 'ACTIVE'
              ? 'bg-emerald-50/60 border-emerald-300 ring-2 ring-emerald-500/20'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-emerald-600">
            <span className="text-xs font-semibold">Đang hoạt động</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-emerald-700 mt-2">{activeCount}</p>
          <p className="text-[11px] text-emerald-600/80 mt-1">Sẵn sàng phục vụ khách</p>
        </div>

        <div
          onClick={() => setStatusFilter('INACTIVE')}
          className={`p-5 rounded-xl border transition-all cursor-pointer ${
            statusFilter === 'INACTIVE'
              ? 'bg-rose-50/60 border-rose-300 ring-2 ring-rose-500/20'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-rose-600">
            <span className="text-xs font-semibold">Tạm đóng cửa</span>
            <XCircle className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-rose-700 mt-2">{inactiveCount}</p>
          <p className="text-[11px] text-rose-600/80 mt-1">Ngưng nhận đơn đặt bàn</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Search input */}
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Tìm kiếm theo tên nhà hàng, địa chỉ, hotline, ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 focus:outline-hidden transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filters and View mode */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Dropdown */}
          <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-200">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | RestaurantStatus)}
              className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-hidden cursor-pointer"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="ACTIVE">Đang hoạt động (ACTIVE)</option>
              <option value="INACTIVE">Tạm đóng cửa (INACTIVE)</option>
            </select>
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white text-blue-600 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Xem dạng lưới"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white text-blue-600 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Xem dạng bảng"
            >
              <ListIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area: Grid or Table */}
      {filteredRestaurants.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-3 shadow-2xs">
          <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200 text-slate-400 flex items-center justify-center mx-auto">
            <Store className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-800">Không tìm thấy nhà hàng nào</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Không có kết quả khớp với bộ lọc hoặc từ khóa tìm kiếm. Vui lòng thử lại hoặc thêm chi nhánh mới.
          </p>
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer mt-2"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm nhà hàng</span>
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredRestaurants.map((restaurant) => {
            const statusObj = getStatusBadge(restaurant.status);
            const StatusIcon = statusObj.icon;
            const resFloors = getFloorsByRestaurant(restaurant.id);
            const resTables = getTablesByRestaurant(restaurant.id);
            const isSelected = selectedRestaurantId === restaurant.id;

            return (
              <div
                key={restaurant.id}
                className={`bg-white rounded-2xl border transition-all duration-200 flex flex-col justify-between overflow-hidden group shadow-2xs hover:shadow-md ${
                  isSelected
                    ? 'border-blue-500 ring-2 ring-blue-500/20'
                    : 'border-slate-200/80 hover:border-slate-300'
                }`}
              >
                <div>
                  {/* Card Header */}
                  <div className="p-5 pb-4 border-b border-slate-100 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border font-black text-sm ${
                          isSelected
                            ? 'bg-blue-600 text-white border-blue-700 shadow-xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        <Store className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                            {restaurant.name}
                          </h3>
                        </div>
                        <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                          ID: #{restaurant.id}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border shrink-0 ${statusObj.bg}`}
                    >
                      <StatusIcon className="w-3 h-3" />
                      <span>{statusObj.label}</span>
                    </span>
                  </div>

                  {/* Card Body Details */}
                  <div className="p-5 space-y-3">
                    {/* Address */}
                    <div className="flex items-start gap-2 text-xs text-slate-600">
                      <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                      <span className="line-clamp-2 leading-relaxed">{restaurant.address}</span>
                    </div>

                    {/* Phone */}
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <Phone className="w-4 h-4 text-emerald-500 shrink-0" />
                      <a
                        href={`tel:${restaurant.phone.replace(/\s+/g, '')}`}
                        className="font-semibold text-slate-800 hover:text-blue-600 transition-colors"
                      >
                        {restaurant.phone}
                      </a>
                    </div>

                    {/* Floor & Table Metrics */}
                    <div className="pt-2 grid grid-cols-2 gap-2">
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2">
                        <Layers className="w-4 h-4 text-indigo-600 shrink-0" />
                        <div>
                          <p className="text-[10px] text-slate-400 font-medium">Quy mô tầng</p>
                          <p className="text-xs font-bold text-slate-800">
                            {resFloors.length} tầng
                          </p>
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2">
                        <Utensils className="w-4 h-4 text-emerald-600 shrink-0" />
                        <div>
                          <p className="text-[10px] text-slate-400 font-medium">Tổng bàn ăn</p>
                          <p className="text-xs font-bold text-slate-800">
                            {resTables.length} bàn
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Date metadata */}
                    <div className="text-[10px] text-slate-400 flex items-center justify-between pt-1">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>Tạo: {new Date(restaurant.createdAt).toLocaleDateString('vi-VN')}</span>
                      </span>
                      <span>
                        Cập nhật: {new Date(restaurant.updatedAt).toLocaleDateString('vi-VN')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setViewingRestaurantId(restaurant.id)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-white hover:text-blue-600 transition-colors border border-transparent hover:border-slate-200 cursor-pointer"
                    title="Xem chi tiết (GET /api/restaurant/{id})"
                  >
                    <Eye className="w-3.5 h-3.5 text-blue-600" />
                    <span>Chi tiết</span>
                  </button>

                  <div className="flex items-center gap-1">
                    {isSelected ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-100 text-blue-800 text-[11px] font-bold">
                        <Sparkles className="w-3 h-3 text-blue-600" />
                        <span>Đang chọn</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setSelectedRestaurantId(restaurant.id)}
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-slate-600 hover:text-blue-600 hover:bg-white transition-colors border border-transparent hover:border-slate-200 cursor-pointer"
                        title="Chọn nhà hàng này làm chi nhánh quản lý hiện tại"
                      >
                        Chọn quản lý
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(restaurant)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-white border border-transparent hover:border-slate-200 transition-colors cursor-pointer"
                      title="Chỉnh sửa (PUT /api/restaurant/{id})"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    {restaurant.status === 'INACTIVE' && (
                      <button
                        type="button"
                        onClick={() => setActivatingRestaurant(restaurant)}
                        className="p-1.5 rounded-lg text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 border border-transparent hover:border-emerald-200 transition-colors cursor-pointer"
                        title="Kích hoạt lại nhà hàng (PUT /api/restaurant/active/{id})"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setDeletingRestaurant(restaurant)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-white border border-transparent hover:border-slate-200 transition-colors cursor-pointer"
                      title="Tạm ngưng / Xóa nhà hàng (DELETE /api/restaurant/{id})"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4">Mã & Chi nhánh</th>
                  <th className="py-3.5 px-4">Địa chỉ cơ sở</th>
                  <th className="py-3.5 px-4">Hotline</th>
                  <th className="py-3.5 px-4 text-center">Tầng / Bàn</th>
                  <th className="py-3.5 px-4 text-center">Trạng thái</th>
                  <th className="py-3.5 px-4">Ngày cập nhật</th>
                  <th className="py-3.5 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredRestaurants.map((restaurant) => {
                  const statusObj = getStatusBadge(restaurant.status);
                  const StatusIcon = statusObj.icon;
                  const resFloors = getFloorsByRestaurant(restaurant.id);
                  const resTables = getTablesByRestaurant(restaurant.id);
                  const isSelected = selectedRestaurantId === restaurant.id;

                  return (
                    <tr
                      key={restaurant.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isSelected ? 'bg-blue-50/40' : ''
                      }`}
                    >
                      {/* Name & ID */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold border ${
                              isSelected
                                ? 'bg-blue-600 text-white border-blue-700'
                                : 'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            <Store className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              <span>{restaurant.name}</span>
                              {isSelected && (
                                <span className="text-[10px] bg-blue-100 text-blue-800 px-1.5 py-0.2 rounded-md font-bold">
                                  Đang chọn
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] font-mono text-slate-400">
                              ID: #{restaurant.id}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Address */}
                      <td className="py-3 px-4 max-w-xs truncate" title={restaurant.address}>
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          <span className="truncate">{restaurant.address}</span>
                        </div>
                      </td>

                      {/* Phone */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                          <Phone className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span>{restaurant.phone}</span>
                        </div>
                      </td>

                      {/* Floors & Tables */}
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-bold">
                          {resFloors.length} tầng • {resTables.length} bàn
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${statusObj.bg}`}
                        >
                          <StatusIcon className="w-3 h-3" />
                          <span>{statusObj.label}</span>
                        </span>
                      </td>

                      {/* Updated Date */}
                      <td className="py-3 px-4 text-slate-400 text-[11px] whitespace-nowrap">
                        {new Date(restaurant.updatedAt).toLocaleDateString('vi-VN')}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingRestaurantId(restaurant.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-slate-100 transition-colors cursor-pointer"
                            title="Xem chi tiết"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(restaurant)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-slate-100 transition-colors cursor-pointer"
                            title="Chỉnh sửa"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {restaurant.status === 'INACTIVE' && (
                            <button
                              type="button"
                              onClick={() => setActivatingRestaurant(restaurant)}
                              className="p-1.5 rounded-lg text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                              title="Kích hoạt lại nhà hàng (PUT /api/restaurant/active/{id})"
                            >
                              <RotateCw className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setDeletingRestaurant(restaurant)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-slate-100 transition-colors cursor-pointer"
                            title="Tạm ngưng / Xóa"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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

      {/* MODAL: ADD RESTAURANT (POST /api/restaurant) */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold">
                  <Plus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white">Thêm Chi Nhánh Nhà Hàng Mới</h3>
                  <p className="text-[11px] text-slate-400">Endpoint: POST /api/restaurant</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Name */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Tên nhà hàng / chi nhánh <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: Chi nhánh Cầu Giấy, Hà Nội"
                  value={formData.name}
                  onChange={(e) => {
                    setFormData({ ...formData, name: e.target.value });
                    if (formErrors.name) setFormErrors({ ...formErrors, name: undefined });
                  }}
                  className={`w-full px-3.5 py-2 text-xs rounded-xl border bg-slate-50 focus:bg-white focus:outline-hidden transition-colors ${
                    formErrors.name ? 'border-rose-300 ring-2 ring-rose-500/10' : 'border-slate-200 focus:border-blue-500'
                  }`}
                />
                {formErrors.name && (
                  <p className="text-[11px] text-rose-500 font-medium">{formErrors.name}</p>
                )}
              </div>

              {/* Address */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Địa chỉ cơ sở <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: Số 123 Đường Cầu Giấy, Quan Hoa, Cầu Giấy, Hà Nội"
                  value={formData.address}
                  onChange={(e) => {
                    setFormData({ ...formData, address: e.target.value });
                    if (formErrors.address) setFormErrors({ ...formErrors, address: undefined });
                  }}
                  className={`w-full px-3.5 py-2 text-xs rounded-xl border bg-slate-50 focus:bg-white focus:outline-hidden transition-colors ${
                    formErrors.address ? 'border-rose-300 ring-2 ring-rose-500/10' : 'border-slate-200 focus:border-blue-500'
                  }`}
                />
                {formErrors.address && (
                  <p className="text-[11px] text-rose-500 font-medium">{formErrors.address}</p>
                )}
              </div>

              {/* Phone */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Số điện thoại liên hệ / Hotline <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: 024 3899 7777 hoặc 0912 345 678"
                  value={formData.phone}
                  onChange={(e) => {
                    setFormData({ ...formData, phone: e.target.value });
                    if (formErrors.phone) setFormErrors({ ...formErrors, phone: undefined });
                  }}
                  className={`w-full px-3.5 py-2 text-xs rounded-xl border bg-slate-50 focus:bg-white focus:outline-hidden transition-colors ${
                    formErrors.phone ? 'border-rose-300 ring-2 ring-rose-500/10' : 'border-slate-200 focus:border-blue-500'
                  }`}
                />
                {formErrors.phone && (
                  <p className="text-[11px] text-rose-500 font-medium">{formErrors.phone}</p>
                )}
              </div>

              <div className="pt-4 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer shadow-xs disabled:opacity-60"
                >
                  {isSubmitting ? 'Đang tạo...' : 'Tạo nhà hàng'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT RESTAURANT (PUT /api/restaurant/{id}) */}
      {editingRestaurant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold">
                  <Edit2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white">Chỉnh Sửa Chi Nhánh Nhà Hàng</h3>
                  <p className="text-[11px] text-slate-400">Endpoint: PUT /api/restaurant/{editingRestaurant.id}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingRestaurant(null)}
                className="text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-center justify-between">
                <span>Mã chi nhánh: <strong className="text-slate-900 font-mono">#{editingRestaurant.id}</strong></span>
                <span>Tạo lúc: {new Date(editingRestaurant.createdAt).toLocaleDateString('vi-VN')}</span>
              </div>

              {/* Name */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Tên nhà hàng / chi nhánh <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => {
                    setFormData({ ...formData, name: e.target.value });
                    if (formErrors.name) setFormErrors({ ...formErrors, name: undefined });
                  }}
                  className={`w-full px-3.5 py-2 text-xs rounded-xl border bg-slate-50 focus:bg-white focus:outline-hidden transition-colors ${
                    formErrors.name ? 'border-rose-300 ring-2 ring-rose-500/10' : 'border-slate-200 focus:border-blue-500'
                  }`}
                />
                {formErrors.name && (
                  <p className="text-[11px] text-rose-500 font-medium">{formErrors.name}</p>
                )}
              </div>

              {/* Address */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Địa chỉ cơ sở <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => {
                    setFormData({ ...formData, address: e.target.value });
                    if (formErrors.address) setFormErrors({ ...formErrors, address: undefined });
                  }}
                  className={`w-full px-3.5 py-2 text-xs rounded-xl border bg-slate-50 focus:bg-white focus:outline-hidden transition-colors ${
                    formErrors.address ? 'border-rose-300 ring-2 ring-rose-500/10' : 'border-slate-200 focus:border-blue-500'
                  }`}
                />
                {formErrors.address && (
                  <p className="text-[11px] text-rose-500 font-medium">{formErrors.address}</p>
                )}
              </div>

              {/* Phone */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Số điện thoại liên hệ / Hotline <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => {
                    setFormData({ ...formData, phone: e.target.value });
                    if (formErrors.phone) setFormErrors({ ...formErrors, phone: undefined });
                  }}
                  className={`w-full px-3.5 py-2 text-xs rounded-xl border bg-slate-50 focus:bg-white focus:outline-hidden transition-colors ${
                    formErrors.phone ? 'border-rose-300 ring-2 ring-rose-500/10' : 'border-slate-200 focus:border-blue-500'
                  }`}
                />
                {formErrors.phone && (
                  <p className="text-[11px] text-rose-500 font-medium">{formErrors.phone}</p>
                )}
              </div>

              <div className="pt-4 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingRestaurant(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer shadow-xs disabled:opacity-60"
                >
                  {isSubmitting ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ACTIVATE RESTAURANT CONFIRMATION (PUT /api/restaurant/active/{id}) */}
      {activatingRestaurant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center mx-auto">
                <RotateCw className="w-6 h-6" />
              </div>

              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900">
                  Kích hoạt lại chi nhánh "{activatingRestaurant.name}"?
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Thao tác này sẽ gửi yêu cầu kích hoạt lại chi nhánh lên Backend API (<code className="text-emerald-600 font-mono">PUT /api/restaurant/active/{activatingRestaurant.id}</code>) để chuyển trạng thái thành <span className="font-semibold text-emerald-600">ACTIVE</span>. Chi nhánh sẽ mở cửa đón khách và vận hành bình thường.
                </p>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-left text-xs space-y-1">
                <p className="font-semibold text-slate-800">Thông tin chi nhánh:</p>
                <p className="text-slate-600">Mã chi nhánh: #{activatingRestaurant.id}</p>
                <p className="text-slate-600">Địa chỉ: {activatingRestaurant.address}</p>
                <p className="text-slate-600">Hotline: {activatingRestaurant.phone}</p>
                <p className="text-slate-600">
                  Trạng thái hiện tại:{' '}
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                    {activatingRestaurant.status} (Tạm ngưng)
                  </span>
                </p>
              </div>

              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActivatingRestaurant(null)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer w-full"
                >
                  Hủy thao tác
                </button>
                <button
                  type="button"
                  onClick={handleConfirmActivate}
                  disabled={isSubmitting}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer shadow-xs w-full disabled:opacity-60 flex items-center justify-center gap-1.5"
                >
                  <RotateCw className={`w-3.5 h-3.5 ${isSubmitting ? 'animate-spin' : ''}`} />
                  <span>{isSubmitting ? 'Đang kích hoạt...' : 'Xác nhận kích hoạt'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: DELETE RESTAURANT CONFIRMATION (DELETE /api/restaurant/{id}) */}
      {deletingRestaurant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center mx-auto">
                <Trash2 className="w-6 h-6" />
              </div>

              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900">
                  Xóa chi nhánh "{deletingRestaurant.name}"?
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Thao tác này sẽ xóa chi nhánh này trên Backend API (<code className="text-rose-600 font-mono">DELETE /api/restaurant/{deletingRestaurant.id}</code>) và toàn bộ dữ liệu các tầng & bàn ăn liên kết. Thao tác không thể hoàn tác.
                </p>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-left text-xs space-y-1">
                <p className="font-semibold text-slate-800">Thông tin chi nhánh:</p>
                <p className="text-slate-600">ID: #{deletingRestaurant.id}</p>
                <p className="text-slate-600">Địa chỉ: {deletingRestaurant.address}</p>
                <p className="text-slate-600">Hotline: {deletingRestaurant.phone}</p>
              </div>

              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setDeletingRestaurant(null)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer w-full"
                >
                  Hủy thao tác
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  disabled={isSubmitting}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer shadow-xs w-full disabled:opacity-60"
                >
                  {isSubmitting ? 'Đang xóa...' : 'Xác nhận xóa'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: RESTAURANT DETAILS (GET /api/restaurant/{id}) */}
      {viewingRestaurantId !== null && (
        <RestaurantDetailModal
          restaurantId={viewingRestaurantId}
          isOpen={true}
          onClose={() => setViewingRestaurantId(null)}
          onEdit={(res) => {
            setViewingRestaurantId(null);
            handleOpenEditModal(res);
          }}
        />
      )}
    </div>
  );
};
