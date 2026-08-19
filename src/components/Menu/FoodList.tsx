import React, { useState, useEffect, useRef } from 'react';
import {
  Utensils,
  Search,
  Plus,
  Edit2,
  Trash2,
  AlertCircle,
  Layers,
  CheckCircle2,
  XCircle,
  X,
  Grid,
  List as ListIcon,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  RotateCw,
  RefreshCw,
  Upload,
  Image as ImageIcon,
  FolderCheck,
  FileImage,
} from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import type { Food, FoodStatus } from '../../types/food';
import { uploadImageApi } from '../../services/foodApi';

const PRESET_IMAGES = [
  { label: 'Lẩu Thái', url: 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=600&q=80' },
  { label: 'Thịt Nướng', url: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80' },
  { label: 'Salad', url: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80' },
  { label: 'Đồ Uống', url: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=600&q=80' },
  { label: 'Tráng Miệng', url: 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=600&q=80' },
];

export const FoodList: React.FC = () => {
  const {
    foods,
    categories,
    isLoadingFoods,
    foodError,
    refetchFoods,
    addFood,
    updateFood,
    deleteFood,
    reactivateFood,
    isLoadingCategories,
    refetchCategories,
  } = useMenu();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | FoodStatus>('ALL');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  // Pagination State (Frontend pagination over fetched API food list)
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(8);
  const [jumpPageInput, setJumpPageInput] = useState<string>('');

  // Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingFood, setEditingFood] = useState<Food | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form Fields
  const [name, setName] = useState('');
  const [price, setPrice] = useState<number>(100000);
  const [url, setUrl] = useState('');
  const [categoryId, setCategoryId] = useState<number>(categories[0]?.id || 1);
  const [status, setStatus] = useState<FoodStatus>('ACTIVE');
  const [formError, setFormError] = useState('');

  // Image Upload State
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState('');
  const [uploadErrorMsg, setUploadErrorMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (file: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadErrorMsg('Vui lòng chọn tập tin hình ảnh hợp lệ (PNG, JPG, JPEG, WEBP, GIF)!');
      return;
    }

    setIsUploadingImage(true);
    setUploadErrorMsg('');
    setUploadSuccessMsg('');

    try {
      const res = await uploadImageApi(file);
      if (res.success && res.data) {
        setUrl(res.data);
        setUploadSuccessMsg(`Ảnh đã tải lên thành công và lưu tại thư mục: public${res.data}`);
      } else {
        setUploadErrorMsg(res.error || res.message || 'Không thể tải ảnh lên máy chủ.');
      }
    } catch (err: any) {
      setUploadErrorMsg(err?.message || 'Có lỗi xảy ra khi tải ảnh lên.');
    } finally {
      setIsUploadingImage(false);
    }
  };

  // Delete Confirm State
  const [deletingFood, setDeletingFood] = useState<Food | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    refetchFoods();
    refetchCategories();
  }, [refetchFoods, refetchCategories]);

  // Refetch categories whenever the Add or Edit Modal is opened
  useEffect(() => {
    if (isAddModalOpen || editingFood) {
      refetchCategories();
    }
  }, [isAddModalOpen, editingFood, refetchCategories]);

  // Toast / Feedback message
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ type, text });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // Reset to Page 1 when filters or pageSize change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategoryId, statusFilter, pageSize]);

  // Set default categoryId if empty when categories load
  useEffect(() => {
    if (categories.length > 0 && (!categoryId || !categories.some(c => c.id === categoryId))) {
      setCategoryId(categories[0].id);
    }
  }, [categories, categoryId]);

  // Filter Foods
  const filteredFoods = foods.filter((food) => {
    const matchesSearch = food.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategoryId === 'ALL' || food.categoryId === selectedCategoryId;
    const matchesStatus = statusFilter === 'ALL' || food.status === statusFilter;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  // Calculate Pagination Variables
  const totalItems = filteredFoods.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedFoods = filteredFoods.slice(startIndex, endIndex);

  // Calculate Page Number array for UI controls
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (safeCurrentPage > 3) pages.push('...');
      const start = Math.max(2, safeCurrentPage - 1);
      const end = Math.min(totalPages - 1, safeCurrentPage + 1);
      for (let i = start; i <= end; i++) pages.push(i);
      if (safeCurrentPage < totalPages - 2) pages.push('...');
      pages.push(totalPages);
    }
    return pages;
  };

  // Calculate Metrics
  const totalFoods = foods.length;
  const activeFoods = foods.filter((f) => f.status === 'ACTIVE').length;
  const inactiveFoods = foods.filter((f) => f.status === 'INACTIVE').length;

  const formatVND = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount);
  };

  const handleOpenAdd = () => {
    refetchCategories();
    setName('');
    setPrice(120000);
    setUrl(PRESET_IMAGES[0].url);
    if (categories.length > 0) {
      setCategoryId(categories[0].id);
    }
    setStatus('ACTIVE');
    setFormError('');
    setUploadSuccessMsg('');
    setUploadErrorMsg('');
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (food: Food) => {
    refetchCategories();
    setEditingFood(food);
    setName(food.name);
    setPrice(food.price);
    setUrl(food.url || '');
    setCategoryId(food.categoryId);
    setStatus(food.status);
    setFormError('');
    setUploadSuccessMsg('');
    setUploadErrorMsg('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError('Vui lòng nhập tên món ăn!');
      return;
    }

    if (price <= 0) {
      setFormError('Giá món ăn phải lớn hơn 0 VND!');
      return;
    }

    if (!categoryId) {
      setFormError('Vui lòng chọn danh mục cho món ăn!');
      return;
    }

    const finalUrl =
      url.trim() ||
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80';

    setIsSubmitting(true);
    setFormError('');

    try {
      if (editingFood) {
        const res = await updateFood(editingFood.id, {
          name: trimmedName,
          price,
          url: finalUrl,
          categoryId,
          status,
        });

        if (res.success) {
          showToast(res.message || 'Cập nhật món ăn thành công!');
          setEditingFood(null);
          setName('');
        } else {
          setFormError(res.message || 'Không thể cập nhật món ăn.');
        }
      } else {
        const res = await addFood({
          name: trimmedName,
          price,
          url: finalUrl,
          categoryId,
          status,
        });

        if (res.success) {
          showToast(res.message || 'Tạo món ăn thành công!');
          setIsAddModalOpen(false);
          setName('');
        } else {
          setFormError(res.message || 'Không thể tạo món ăn.');
        }
      }
    } catch (err: any) {
      setFormError(err?.message || 'Có lỗi xảy ra khi gọi API.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingFood) return;
    setIsDeleting(true);
    try {
      const res = await deleteFood(deletingFood.id);
      if (res.success) {
        showToast(res.message || 'Xóa món ăn thành công!');
        setDeletingFood(null);
      } else {
        showToast(res.message || 'Không thể xóa món ăn.', 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'Lỗi khi kết nối máy chủ để xóa món.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleQuickStatusToggle = async (food: Food) => {
    try {
      if (food.status === 'ACTIVE') {
        const res = await deleteFood(food.id);
        if (res.success) {
          showToast(res.message || 'Đã chuyển trạng thái món sang INACTIVE');
        } else {
          showToast(res.message || 'Lỗi chuyển trạng thái', 'error');
        }
      } else {
        const res = await reactivateFood(food.id);
        if (res.success) {
          showToast(res.message || 'Kích hoạt lại món ăn (ACTIVE) thành công!');
        } else {
          showToast(res.message || 'Lỗi kích hoạt lại món ăn', 'error');
        }
      }
    } catch (err: any) {
      showToast(err?.message || 'Lỗi kết nối máy chủ', 'error');
    }
  };

  const handleCategoryFilterChange = (val: string) => {
    const nextVal = val === 'ALL' ? 'ALL' : Number(val);
    setSelectedCategoryId(nextVal);
    refetchFoods(nextVal);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold animate-in fade-in slide-in-from-top-2 duration-200 ${
            toastMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {toastMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{toastMessage.text}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="ml-2 text-slate-400 hover:text-slate-600"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
              <Utensils className="w-3.5 h-3.5" />
              <span>FoodEntity (foods)</span>
            </div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-mono text-[11px]">
              <span>GET /api/food</span>
            </div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              API Gateway Sync
            </span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Quản lý danh sách món ăn
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">
            Tương tác trực tiếp với Backend FoodController qua API Gateway (GET, POST, PUT, DELETE) không qua dữ liệu mẫu.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => refetchFoods(selectedCategoryId)}
            disabled={isLoadingFoods}
            className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition-all cursor-pointer shadow-2xs disabled:opacity-50"
            title="Làm mới dữ liệu từ API"
          >
            <RotateCw className={`w-4 h-4 ${isLoadingFoods ? 'animate-spin text-blue-600' : ''}`} />
          </button>
          <button
            type="button"
            id="add-food-button"
            onClick={handleOpenAdd}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-all shadow-sm shadow-blue-500/20 active:scale-95 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm món ăn mới</span>
          </button>
        </div>
      </div>

      {/* Error Alert if any */}
      {foodError && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{foodError}</span>
          </div>
          <button
            type="button"
            onClick={() => refetchFoods(selectedCategoryId)}
            className="px-3 py-1 bg-rose-600 text-white rounded-lg text-[11px] font-semibold hover:bg-rose-700 transition-colors shrink-0"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Tổng món ăn</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Utensils className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{totalFoods}</p>
          <p className="text-[11px] text-slate-500 mt-1">Trong thực đơn</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Đang kinh doanh</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{activeFoods}</p>
          <p className="text-[11px] text-emerald-600 font-medium mt-1">ACTIVE - Phục vụ khách</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Ngừng kinh doanh / Tạm ẩn</span>
            <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{inactiveFoods}</p>
          <p className="text-[11px] text-slate-400 mt-1">INACTIVE - Tạm ngưng bán</p>
        </div>
      </div>

      {/* Toolbar Filters & Controls */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-center gap-2 w-full md:w-auto">
          {/* Search */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm theo tên món..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
          </div>

          {/* Category Dropdown Filter (uses GET /api/food/category/{id}) */}
          <select
            value={selectedCategoryId}
            onChange={(e) => handleCategoryFilterChange(e.target.value)}
            disabled={isLoadingCategories}
            className="w-full sm:w-48 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all cursor-pointer"
          >
            <option value="ALL">Tất cả danh mục ({categories.length})</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Status Filters & View Switcher */}
        <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs font-medium">
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                statusFilter === 'ALL'
                  ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tất cả
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('ACTIVE')}
              className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                statusFilter === 'ACTIVE'
                  ? 'bg-white text-emerald-700 font-semibold shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Đang bán (ACTIVE)
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('INACTIVE')}
              className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                statusFilter === 'INACTIVE'
                  ? 'bg-white text-slate-700 font-semibold shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tạm ẩn (INACTIVE)
            </button>
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-md transition-all cursor-pointer ${
                viewMode === 'table' ? 'bg-white text-blue-600 shadow-2xs' : 'text-slate-400 hover:text-slate-600'
              }`}
              title="Xem dạng Bảng"
            >
              <ListIcon className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md transition-all cursor-pointer ${
                viewMode === 'grid' ? 'bg-white text-blue-600 shadow-2xs' : 'text-slate-400 hover:text-slate-600'
              }`}
              title="Xem dạng Lưới Thẻ"
            >
              <Grid className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Loading Indicator */}
      {isLoadingFoods && (
        <div className="py-8 text-center flex flex-col items-center justify-center gap-2 text-slate-500">
          <RefreshCw className="w-6 h-6 animate-spin text-blue-600" />
          <span className="text-xs font-medium">Đang đồng bộ dữ liệu món ăn từ Backend...</span>
        </div>
      )}

      {/* Main Content Area: Table vs Grid */}
      {!isLoadingFoods && viewMode === 'table' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-4">Hình ảnh</th>
                  <th className="py-3.5 px-4">Tên món ăn</th>
                  <th className="py-3.5 px-4">Danh mục (Category)</th>
                  <th className="py-3.5 px-4">Đơn giá (Price)</th>
                  <th className="py-3.5 px-4">Trạng thái (status)</th>
                  <th className="py-3.5 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {paginatedFoods.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      <Utensils className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                      <p className="font-semibold text-slate-600 text-sm">
                        Không tìm thấy món ăn nào
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        {foods.length === 0
                          ? 'Chưa có dữ liệu món ăn trên hệ thống. Hãy thêm món ăn mới.'
                          : 'Hãy thử điều chỉnh từ khóa hoặc bộ lọc danh mục.'}
                      </p>
                    </td>
                  </tr>
                ) : (
                  paginatedFoods.map((food) => {
                    const cat = categories.find((c) => c.id === food.categoryId);

                    return (
                      <tr
                        key={food.id}
                        className="hover:bg-slate-50/80 transition-colors group"
                      >
                        <td className="py-3 px-4">
                          <img
                            src={food.url}
                            alt={food.name}
                            className="w-12 h-12 rounded-xl object-cover border border-slate-200 shadow-2xs bg-slate-100 shrink-0"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src =
                                'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80';
                            }}
                          />
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          <div>
                            <span className="text-sm">{food.name}</span>
                            <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                              ID: #{food.id}
                            </p>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold">
                            <Layers className="w-3 h-3 text-blue-500" />
                            <span>{cat?.name || `Danh mục #${food.categoryId}`}</span>
                          </span>
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900 text-sm">
                          {formatVND(food.price)}
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => handleQuickStatusToggle(food)}
                            title="Bấm để chuyển nhanh trạng thái (gọi POST /api/food/active/{foodId} hoặc PUT /api/food/delete/{id})"
                            className="cursor-pointer group/btn inline-block"
                          >
                            {food.status === 'ACTIVE' ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-xs font-semibold group-hover/btn:bg-emerald-100 transition-colors">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                Đang bán (ACTIVE)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-xs font-semibold group-hover/btn:bg-slate-200 transition-colors">
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                                Tạm ẩn (INACTIVE)
                              </span>
                            )}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {food.status === 'INACTIVE' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await reactivateFood(food.id);
                                  if (res.success) {
                                    showToast('Kích hoạt lại món ăn thành công!');
                                  } else {
                                    showToast(res.message || 'Lỗi kích hoạt', 'error');
                                  }
                                }}
                                className="p-1.5 rounded-lg text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                                title="Kích hoạt lại món ăn (ACTIVE)"
                              >
                                <RotateCw className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(food)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                              title="Sửa thông tin món (PUT /api/food/{id})"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingFood(food)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Xóa món ăn (PUT /api/food/delete/{id})"
                            >
                              <Trash2 className="w-4 h-4" />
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
      )}

      {/* Grid Cards View */}
      {!isLoadingFoods && viewMode === 'grid' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {paginatedFoods.length === 0 ? (
            <div className="col-span-full py-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
              <Utensils className="w-10 h-10 mx-auto mb-2 text-slate-300" />
              <p className="font-semibold text-slate-600 text-sm">
                Không tìm thấy món ăn nào
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {foods.length === 0
                  ? 'Chưa có dữ liệu món ăn trên hệ thống. Hãy thêm món ăn mới.'
                  : 'Hãy thử điều chỉnh từ khóa hoặc bộ lọc danh mục.'}
              </p>
            </div>
          ) : (
            paginatedFoods.map((food) => {
              const cat = categories.find((c) => c.id === food.categoryId);

              return (
                <div
                  key={food.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col hover:border-slate-300 transition-all group"
                >
                  <div className="relative h-44 bg-slate-100 overflow-hidden">
                    <img
                      src={food.url}
                      alt={food.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80';
                      }}
                    />
                    <div className="absolute top-2 left-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/95 backdrop-blur-xs text-slate-800 text-[11px] font-bold shadow-2xs">
                        {cat?.name || `Mục #${food.categoryId}`}
                      </span>
                    </div>

                    <div className="absolute top-2 right-2 flex items-center gap-1">
                      {food.status === 'INACTIVE' && (
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await reactivateFood(food.id);
                            if (res.success) {
                              showToast('Kích hoạt lại món ăn thành công!');
                            } else {
                              showToast(res.message || 'Lỗi kích hoạt', 'error');
                            }
                          }}
                          className="p-1.5 rounded-lg bg-white/90 backdrop-blur-xs text-emerald-600 hover:text-emerald-700 transition-colors cursor-pointer shadow-2xs"
                          title="Kích hoạt lại món ăn"
                        >
                          <RotateCw className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(food)}
                        className="p-1.5 rounded-lg bg-white/90 backdrop-blur-xs text-slate-700 hover:text-blue-600 transition-colors cursor-pointer shadow-2xs"
                        title="Sửa thông tin món"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingFood(food)}
                        className="p-1.5 rounded-lg bg-white/90 backdrop-blur-xs text-slate-700 hover:text-rose-600 transition-colors cursor-pointer shadow-2xs"
                        title="Xóa món ăn"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm leading-snug line-clamp-2">
                        {food.name}
                      </h3>
                      <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                        ID: #{food.id}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-base font-bold text-slate-900">
                        {formatVND(food.price)}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleQuickStatusToggle(food)}
                        className="cursor-pointer"
                        title="Chuyển trạng thái nhanh"
                      >
                        {food.status === 'ACTIVE' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold border border-emerald-200">
                            Đang bán
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold border border-slate-200">
                            Tạm ẩn
                          </span>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Pagination Controls Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col lg:flex-row items-center justify-between gap-4">
        {/* Left: Size Selector & Range Info */}
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
            <span className="font-medium text-slate-500">Hiển thị:</span>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="bg-transparent font-bold text-slate-800 focus:outline-none cursor-pointer"
            >
              <option value={5}>5 món/trang</option>
              <option value={8}>8 món/trang</option>
              <option value={10}>10 món/trang</option>
              <option value={15}>15 món/trang</option>
              <option value={20}>20 món/trang</option>
              <option value={50}>50 món/trang</option>
            </select>
          </div>

          <span className="font-medium">
            Đang xem <strong className="text-slate-900">{totalItems > 0 ? startIndex + 1 : 0}</strong> - <strong className="text-slate-900">{endIndex}</strong> trên tổng <strong className="text-blue-600">{totalItems}</strong> món
          </span>

          <span className="hidden sm:inline-block text-slate-300">|</span>

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-semibold text-[11px]">
            Trang {safeCurrentPage} / {totalPages}
          </span>
        </div>

        {/* Right: Page Navigation Buttons & Quick Jump */}
        <div className="flex flex-wrap items-center gap-2">
          {/* First Page */}
          <button
            type="button"
            onClick={() => setCurrentPage(1)}
            disabled={safeCurrentPage === 1}
            className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shadow-2xs"
            title="Trang đầu tiên"
          >
            <ChevronsLeft className="w-4 h-4" />
          </button>

          {/* Prev Page */}
          <button
            type="button"
            onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
            disabled={safeCurrentPage === 1}
            className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shadow-2xs"
            title="Trang trước"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {/* Page Number Buttons */}
          <div className="flex items-center gap-1">
            {getPageNumbers().map((num, idx) => {
              if (typeof num === 'string') {
                return (
                  <span key={idx} className="px-2 py-1 text-slate-400 text-xs font-bold">
                    ...
                  </span>
                );
              }
              const isCurrent = num === safeCurrentPage;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCurrentPage(num)}
                  className={`min-w-[32px] h-8 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isCurrent
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {num}
                </button>
              );
            })}
          </div>

          {/* Next Page */}
          <button
            type="button"
            onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
            disabled={safeCurrentPage === totalPages || totalItems === 0}
            className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shadow-2xs"
            title="Trang tiếp theo"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* Last Page */}
          <button
            type="button"
            onClick={() => setCurrentPage(totalPages)}
            disabled={safeCurrentPage === totalPages || totalItems === 0}
            className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shadow-2xs"
            title="Trang cuối"
          >
            <ChevronsRight className="w-4 h-4" />
          </button>

          {/* Quick Jump */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const p = Number(jumpPageInput);
              if (p >= 1 && p <= totalPages) {
                setCurrentPage(p);
                setJumpPageInput('');
              }
            }}
            className="flex items-center gap-1.5 ml-1 pl-2 border-l border-slate-200"
          >
            <span className="text-[11px] text-slate-400 font-medium">Đến:</span>
            <input
              type="number"
              min={1}
              max={totalPages}
              placeholder="#"
              value={jumpPageInput}
              onChange={(e) => setJumpPageInput(e.target.value)}
              className="w-12 px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-center text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </form>
        </div>
      </div>

      {/* Add / Edit Food Modal */}
      {(isAddModalOpen || editingFood) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Utensils className="w-5 h-5 text-blue-600" />
                <span>
                  {editingFood ? `Chỉnh sửa món ăn #${editingFood.id}` : 'Thêm món ăn mới'}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEditingFood(null);
                }}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Dish Name */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Tên món ăn <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Nhập tên món ăn..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  required
                />
              </div>

              {/* Price & Category Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Đơn giá (VND) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="any"
                      value={price}
                      onChange={(e) => setPrice(Number(e.target.value))}
                      className="w-full pl-3 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                      required
                      min={0}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                      ₫
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {formatVND(price || 0)}
                  </p>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 flex items-center justify-between">
                    <span>
                      Danh mục món (categoryId) <span className="text-rose-500">*</span>
                    </span>
                    {isLoadingCategories && (
                      <span className="text-[10px] text-blue-600 font-normal flex items-center gap-1">
                        <RefreshCw className="w-3 h-3 animate-spin" /> Đang tải API...
                      </span>
                    )}
                  </label>
                  <select
                    id="food-category-select"
                    value={categoryId}
                    onChange={(e) => setCategoryId(Number(e.target.value))}
                    disabled={isLoadingCategories}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all cursor-pointer disabled:opacity-60"
                  >
                    {isLoadingCategories ? (
                      <option value="">Đang gọi API GET /menu/api/category...</option>
                    ) : categories.length === 0 ? (
                      <option value={1}>Chưa có danh mục (Mặc định ID #1)</option>
                    ) : (
                      categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} (ID: #{c.id})
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              {/* Image Upload & Selection */}
              <div className="space-y-3 p-3 bg-slate-50/80 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-blue-600" />
                    <span>Hình ảnh món ăn (Upload & Lưu vào thư mục)</span>
                  </label>
                  <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                    public/uploads/
                  </span>
                </div>

                {/* File Input (Hidden) */}
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileUpload(file);
                  }}
                />

                {/* Upload Button / Drag-Drop Box */}
                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleFileUpload(file);
                  }}
                  className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all ${
                    isUploadingImage
                      ? 'border-blue-400 bg-blue-50/50'
                      : 'border-slate-300 hover:border-blue-500 hover:bg-blue-50/30'
                  }`}
                >
                  {isUploadingImage ? (
                    <div className="flex flex-col items-center justify-center gap-2 py-2">
                      <RefreshCw className="w-6 h-6 text-blue-600 animate-spin" />
                      <span className="text-xs font-semibold text-blue-700">
                        Đang lưu ảnh vào thư mục public/uploads...
                      </span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center shadow-2xs">
                        <Upload className="w-4 h-4" />
                      </div>
                      <p className="text-xs font-bold text-slate-800">
                        Bấm để chọn ảnh từ máy tính hoặc kéo thả vào đây
                      </p>
                      <p className="text-[10px] text-slate-500">
                        Hỗ trợ PNG, JPG, JPEG, WEBP, GIF (Tối đa 10MB)
                      </p>
                    </div>
                  )}
                </div>

                {/* Upload Messages */}
                {uploadSuccessMsg && (
                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-[11px] font-medium flex items-center gap-2">
                    <FolderCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="break-all">{uploadSuccessMsg}</span>
                  </div>
                )}

                {uploadErrorMsg && (
                  <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-[11px] font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{uploadErrorMsg}</span>
                  </div>
                )}

                {/* Image Preview & Manual URL */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center gap-3">
                    {/* Live Preview Box */}
                    {url ? (
                      <div className="relative w-16 h-16 rounded-xl border border-slate-200 overflow-hidden shrink-0 bg-slate-100 shadow-2xs">
                        <img
                          src={url}
                          alt="Xem trước món ăn"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src =
                              'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80';
                          }}
                        />
                      </div>
                    ) : (
                      <div className="w-16 h-16 rounded-xl border border-dashed border-slate-300 flex flex-col items-center justify-center shrink-0 bg-white text-slate-400">
                        <FileImage className="w-5 h-5" />
                        <span className="text-[9px]">Chưa có ảnh</span>
                      </div>
                    )}

                    {/* Manual URL Input */}
                    <div className="flex-1 space-y-1">
                      <label className="text-[11px] font-semibold text-slate-600 block">
                        Đường dẫn URL / Thư mục ảnh (url)
                      </label>
                      <input
                        type="text"
                        placeholder="VD: /uploads/food-1724000000.png hoặc https://..."
                        value={url}
                        onChange={(e) => {
                          setUrl(e.target.value);
                          setUploadSuccessMsg('');
                          setUploadErrorMsg('');
                        }}
                        className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                      />
                    </div>
                  </div>

                  {/* Preset Thumbnails */}
                  <div>
                    <span className="text-[10px] font-medium text-slate-500 block mb-1">
                      Hoặc chọn nhanh ảnh gợi ý sẵn:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {PRESET_IMAGES.map((img, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setUrl(img.url);
                            setUploadSuccessMsg('');
                            setUploadErrorMsg('');
                          }}
                          className={`text-[10px] px-2 py-0.5 rounded-lg border transition-all cursor-pointer ${
                            url === img.url
                              ? 'bg-blue-600 border-blue-600 text-white font-bold shadow-2xs'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {img.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Status Radio Buttons */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Trạng thái kinh doanh (status)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setStatus('ACTIVE')}
                    className={`py-2 px-2 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                      status === 'ACTIVE'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800 shadow-2xs'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>ACTIVE (Đang bán)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setStatus('INACTIVE')}
                    className={`py-2 px-2 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                      status === 'INACTIVE'
                        ? 'bg-slate-200 border-slate-300 text-slate-800 shadow-2xs'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <XCircle className="w-3.5 h-3.5 text-slate-500" />
                    <span>INACTIVE (Tạm ẩn)</span>
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setEditingFood(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-colors cursor-pointer shadow-sm shadow-blue-500/20 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang xử lý...</span>
                    </>
                  ) : (
                    <span>{editingFood ? 'Lưu cập nhật' : 'Tạo món ăn'}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingFood && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-sm w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-900">
                Xóa món ăn khỏi hệ thống?
              </h3>
              <p className="text-xs text-slate-500">
                Bạn có chắc muốn xóa món <span className="font-bold text-slate-900">"{deletingFood.name}"</span> (ID: #{deletingFood.id})? Hệ thống sẽ gọi API <code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-[10px]">PUT /api/food/delete/{deletingFood.id}</code>.
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeletingFood(null)}
                className="w-1/2 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteConfirm}
                className="inline-flex items-center justify-center gap-1 w-1/2 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs transition-colors cursor-pointer shadow-sm disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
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
