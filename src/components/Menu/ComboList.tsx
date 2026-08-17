import React, { useState, useEffect } from 'react';
import {
  Package,
  Search,
  Filter,
  Plus,
  Edit2,
  Trash2,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Utensils,
  X,
  ChevronRight,
  PlusCircle,
  MinusCircle,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import type { Combo, ComboStatus } from '../../types/food';

export const ComboList: React.FC = () => {
  const {
    combos,
    foods,
    comboDetails,
    categories,
    isLoadingCombos,
    comboError,
    refetchCombos,
    addCombo,
    updateCombo,
    deleteCombo,
    addFoodToCombo,
    removeFoodFromCombo,
    getFoodsByCombo,
    refetchFoods,
    refetchCategories,
  } = useMenu();

  useEffect(() => {
    refetchCombos();
    if (foods.length === 0) refetchFoods();
    if (categories.length === 0) refetchCategories();
  }, [refetchCombos, refetchFoods, refetchCategories, foods.length, categories.length]);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ComboStatus>('ALL');

  // Add / Edit Combo Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingCombo, setEditingCombo] = useState<Combo | null>(null);
  const [comboName, setComboName] = useState('');
  const [selectedFoodIds, setSelectedFoodIds] = useState<number[]>([]);
  const [foodSearchInModal, setFoodSearchInModal] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Manage Combo Details Modal State
  const [detailModalCombo, setDetailModalCombo] = useState<Combo | null>(null);
  const [detailActionLoading, setDetailActionLoading] = useState<number | null>(null);

  // Delete Confirm Modal State
  const [deletingCombo, setDeletingCombo] = useState<Combo | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Success / Status Toast
  const [statusNotification, setStatusNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setStatusNotification({ type, message });
    setTimeout(() => {
      setStatusNotification(null);
    }, 4000);
  };

  // Filtering
  const filteredCombos = combos.filter((combo) => {
    const matchesSearch = combo.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || combo.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const formatVND = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount);
  };

  // Metrics
  const totalCombos = combos.length;
  const activeCombos = combos.filter((c) => c.status === 'ACTIVE').length;
  const inactiveCombos = combos.filter((c) => c.status === 'INACTIVE').length;
  const totalComboDetails = comboDetails.length;

  const handleOpenAdd = () => {
    setComboName('');
    setSelectedFoodIds([]);
    setFoodSearchInModal('');
    setFormError('');
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (combo: Combo) => {
    setEditingCombo(combo);
    setComboName(combo.name);
    const existingFoods = getFoodsByCombo(combo.id);
    setSelectedFoodIds(existingFoods.map((f) => f.id));
    setFoodSearchInModal('');
    setFormError('');
  };

  const handleSaveCombo = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = comboName.trim();
    if (!trimmed) {
      setFormError('Vui lòng nhập tên Combo!');
      return;
    }

    setIsSubmitting(true);
    setFormError('');

    try {
      if (editingCombo) {
        const result = await updateCombo(editingCombo.id, trimmed, selectedFoodIds);
        if (result.success) {
          showNotification('success', result.message || 'Cập nhật combo thành công');
          setEditingCombo(null);
          setComboName('');
        } else {
          setFormError(result.message || 'Không thể cập nhật combo');
        }
      } else {
        const result = await addCombo(trimmed, selectedFoodIds);
        if (result.success) {
          showNotification('success', result.message || 'Tạo combo mới thành công');
          setIsAddModalOpen(false);
          setComboName('');
        } else {
          setFormError(result.message || 'Không thể tạo combo mới');
        }
      }
    } catch (err: any) {
      setFormError(err?.message || 'Đã có lỗi xảy ra khi xử lý');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingCombo) return;
    setIsDeleting(true);
    try {
      const result = await deleteCombo(deletingCombo.id);
      if (result.success) {
        showNotification('success', result.message || 'Đã xóa combo thành công');
        setDeletingCombo(null);
      } else {
        showNotification('error', result.message || 'Không thể xóa combo');
      }
    } catch (err: any) {
      showNotification('error', err?.message || 'Lỗi khi xóa combo');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleAddFoodToDetail = async (comboId: number, foodId: number) => {
    setDetailActionLoading(foodId);
    try {
      const result = await addFoodToCombo(comboId, foodId);
      if (result.success) {
        showNotification('success', 'Đã thêm món vào combo');
      } else {
        showNotification('error', result.message || 'Không thể thêm món vào combo');
      }
    } catch (err: any) {
      showNotification('error', err?.message || 'Lỗi khi thêm món');
    } finally {
      setDetailActionLoading(null);
    }
  };

  const handleRemoveFoodFromDetail = async (comboId: number, foodId: number) => {
    setDetailActionLoading(foodId);
    try {
      const result = await removeFoodFromCombo(comboId, foodId);
      if (result.success) {
        showNotification('success', 'Đã gỡ món khỏi combo');
      } else {
        showNotification('error', result.message || 'Không thể gỡ món khỏi combo');
      }
    } catch (err: any) {
      showNotification('error', err?.message || 'Lỗi khi gỡ món');
    } finally {
      setDetailActionLoading(null);
    }
  };

  const toggleSelectFoodInForm = (foodId: number) => {
    setSelectedFoodIds((prev) =>
      prev.includes(foodId) ? prev.filter((id) => id !== foodId) : [...prev, foodId]
    );
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Toast notification */}
      {statusNotification && (
        <div
          className={`fixed top-5 right-5 z-50 p-4 rounded-xl shadow-lg border text-xs sm:text-sm font-semibold flex items-center gap-2.5 animate-in slide-in-from-top-3 duration-200 ${
            statusNotification.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
              : 'bg-rose-50 text-rose-900 border-rose-200'
          }`}
        >
          {statusNotification.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{statusNotification.message}</span>
          <button
            type="button"
            onClick={() => setStatusNotification(null)}
            className="p-1 hover:bg-black/5 rounded-md ml-2"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Page Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
            <Package className="w-3.5 h-3.5" />
            <span>ComboController (API: /menu/api/combo)</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Quản lý Combo & Chi tiết Combo
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">
            Tạo gói tiết kiệm kết hợp nhiều món ăn (`combo_details`), đồng bộ trực tiếp với Backend API (`ComboCreateRequest`, `ComboUpdateRequest`).
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => refetchCombos()}
            disabled={isLoadingCombos}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-all active:scale-95 cursor-pointer disabled:opacity-50"
            title="Tải lại từ API Gateway"
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingCombos ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Làm mới</span>
          </button>

          <button
            type="button"
            id="add-combo-button"
            onClick={handleOpenAdd}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-all shadow-sm shadow-blue-500/20 active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo Combo mới</span>
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {comboError && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{comboError}</span>
          </div>
          <button
            type="button"
            onClick={() => refetchCombos()}
            className="px-3 py-1 bg-rose-100 hover:bg-rose-200 text-rose-900 font-bold rounded-lg transition-colors cursor-pointer text-xs"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Tổng Combo</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{totalCombos}</p>
          <p className="text-[11px] text-slate-500 mt-1">Dữ liệu từ API Gateway</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Đang kinh doanh</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{activeCombos}</p>
          <p className="text-[11px] text-emerald-600 font-medium mt-1">Hiển thị gọi món</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Chi tiết món trong Combo</span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Utensils className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{totalComboDetails}</p>
          <p className="text-[11px] text-indigo-600 font-medium mt-1">Liên kết combo_details</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Đang tạm ẩn</span>
            <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{inactiveCombos}</p>
          <p className="text-[11px] text-slate-400 mt-1">Tạm dừng bán</p>
        </div>
      </div>

      {/* Toolbar Filter */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Tìm theo tên combo..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs font-medium">
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1 rounded-md transition-all cursor-pointer ${
                statusFilter === 'ALL'
                  ? 'bg-white text-slate-900 font-semibold shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tất cả ({totalCombos})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('ACTIVE')}
              className={`px-3 py-1 rounded-md transition-all cursor-pointer ${
                statusFilter === 'ACTIVE'
                  ? 'bg-white text-emerald-700 font-semibold shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Hoạt động ({activeCombos})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('INACTIVE')}
              className={`px-3 py-1 rounded-md transition-all cursor-pointer ${
                statusFilter === 'INACTIVE'
                  ? 'bg-white text-slate-700 font-semibold shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tạm dừng ({inactiveCombos})
            </button>
          </div>
        </div>
      </div>

      {/* Loading Skeleton */}
      {isLoadingCombos && combos.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 animate-pulse"
            >
              <div className="h-5 bg-slate-200 rounded w-1/3" />
              <div className="h-4 bg-slate-100 rounded w-2/3" />
              <div className="h-20 bg-slate-100 rounded-xl" />
              <div className="h-8 bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      ) : (
        /* Combo Cards Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredCombos.length === 0 ? (
            <div className="col-span-full bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-2">
              <Package className="w-12 h-12 text-slate-300 mx-auto" />
              <h3 className="font-bold text-slate-800 text-base">Không tìm thấy Combo nào</h3>
              <p className="text-xs text-slate-500">
                Hãy bấm "Tạo Combo mới" để khởi tạo gói thực đơn ưu đãi cho nhà hàng.
              </p>
            </div>
          ) : (
            filteredCombos.map((combo) => {
              const comboFoods = getFoodsByCombo(combo.id);
              const totalOriginalPrice = comboFoods.reduce((sum, f) => sum + f.price, 0);

              return (
                <div
                  key={combo.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col justify-between hover:border-slate-300 transition-all group"
                >
                  {/* Combo Card Header */}
                  <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 font-mono text-[10px] font-bold">
                          COMBO #{combo.id}
                        </span>
                        {combo.status === 'ACTIVE' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            ACTIVE
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold border border-slate-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                            INACTIVE
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-slate-900 leading-snug truncate">
                        {combo.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(combo)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                        title="Sửa thông tin Combo"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingCombo(combo)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Xóa Combo"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Combo Included Foods List (combo_details) */}
                  <div className="p-5 flex-1 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-500 flex items-center gap-1.5">
                        <Utensils className="w-3.5 h-3.5 text-blue-600" />
                        <span>Danh sách món trong combo ({comboFoods.length} món)</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setDetailModalCombo(combo)}
                        className="text-blue-600 hover:text-blue-700 font-bold hover:underline inline-flex items-center gap-0.5 cursor-pointer text-xs"
                      >
                        <span>Quản lý chi tiết</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {comboFoods.length === 0 ? (
                      <div className="p-4 bg-amber-50/60 border border-amber-200/80 rounded-xl text-amber-800 text-xs flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                        <span>Combo này chưa có món ăn nào! Hãy thêm món ngay.</span>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {comboFoods.map((food) => {
                          const cat = categories.find((c) => c.id === food.categoryId);

                          return (
                            <div
                              key={food.id}
                              className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-200/60 text-xs hover:bg-slate-100/60 transition-colors"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <img
                                  src={food.url}
                                  alt={food.name}
                                  className="w-9 h-9 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
                                  onError={(e) => {
                                    (e.target as HTMLImageElement).src =
                                      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80';
                                  }}
                                />
                                <div className="min-w-0">
                                  <p className="font-semibold text-slate-800 truncate">
                                    {food.name}
                                  </p>
                                  <p className="text-[10px] text-slate-400">
                                    {cat?.name || 'Món lẻ'}
                                  </p>
                                </div>
                              </div>
                              <span className="font-bold text-slate-700 shrink-0 ml-2">
                                {formatVND(food.price)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Combo Card Footer: Total Value */}
                  <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] text-slate-500 font-medium block">
                        Tổng giá món lẻ:
                      </span>
                      <span className="text-base font-bold text-blue-700">
                        {formatVND(totalOriginalPrice)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setDetailModalCombo(combo)}
                      className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-blue-300 hover:bg-blue-50 text-blue-700 font-semibold text-xs transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Thêm / Xóa món</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Add / Edit Combo Modal */}
      {(isAddModalOpen || editingCombo) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-xl w-full p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Package className="w-5 h-5 text-blue-600" />
                <span>
                  {editingCombo ? 'Chỉnh sửa thông tin Combo' : 'Tạo Combo thực đơn mới'}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  if (!isSubmitting) {
                    setIsAddModalOpen(false);
                    setEditingCombo(null);
                  }
                }}
                disabled={isSubmitting}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCombo} className="space-y-4">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Combo Name */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Tên Combo <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: Combo Lẩu Nướng Hải Sản 4 Người..."
                  value={comboName}
                  onChange={(e) => setComboName(e.target.value)}
                  disabled={isSubmitting}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all disabled:opacity-60"
                  autoFocus
                />
              </div>

              {/* Food Selection for Combo Details */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Utensils className="w-4 h-4 text-blue-600" />
                    <span>Chọn món ăn bao gồm trong Combo (`details`)</span>
                  </label>
                  <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">
                    Đã chọn: {selectedFoodIds.length} món
                  </span>
                </div>

                {/* Filter dish inside modal */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Lọc món ăn trong danh sách..."
                    value={foodSearchInModal}
                    onChange={(e) => setFoodSearchInModal(e.target.value)}
                    disabled={isSubmitting}
                    className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>

                <div className="max-h-52 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 p-1 bg-slate-50/50 space-y-1">
                  {foods
                    .filter((f) =>
                      f.name.toLowerCase().includes(foodSearchInModal.toLowerCase())
                    )
                    .map((food) => {
                      const isSelected = selectedFoodIds.includes(food.id);
                      const cat = categories.find((c) => c.id === food.categoryId);

                      return (
                        <div
                          key={food.id}
                          onClick={() => {
                            if (!isSubmitting) toggleSelectFoodInForm(food.id);
                          }}
                          className={`p-2 rounded-lg flex items-center justify-between cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-blue-50/80 border border-blue-200 text-blue-900 font-semibold'
                              : 'hover:bg-slate-100 text-slate-700'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              disabled={isSubmitting}
                              onChange={() => {}} // handled by parent div
                              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                            />
                            <img
                              src={food.url}
                              alt={food.name}
                              className="w-8 h-8 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-xs truncate">{food.name}</p>
                              <p className="text-[10px] text-slate-400">
                                {cat?.name || 'Món ăn'}
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-bold text-slate-800 ml-2">
                            {formatVND(food.price)}
                          </span>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Form Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setEditingCombo(null);
                  }}
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-colors cursor-pointer shadow-sm shadow-blue-500/20 flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang lưu...</span>
                    </>
                  ) : editingCombo ? (
                    'Lưu cập nhật'
                  ) : (
                    'Tạo Combo'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage Combo Details Modal (`combo_details`) */}
      {detailModalCombo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-2xl w-full p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-mono text-[10px] font-bold">
                    Combo #{detailModalCombo.id}
                  </span>
                  <h3 className="text-base font-bold text-slate-900">
                    Chi tiết món ăn trong {detailModalCombo.name}
                  </h3>
                </div>
                <p className="text-xs text-slate-500">
                  Thêm hoặc bớt món ăn trực tiếp vào `details` của Combo, đồng bộ ngay với Backend API.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailModalCombo(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Left Column: Current Included Foods */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center justify-between">
                  <span>Món đang có trong Combo</span>
                  <span className="text-blue-600 font-bold">
                    {getFoodsByCombo(detailModalCombo.id).length} món
                  </span>
                </h4>

                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {getFoodsByCombo(detailModalCombo.id).length === 0 ? (
                    <p className="text-xs text-slate-400 italic text-center py-6">
                      Chưa có món nào. Vui lòng chọn món ở cột bên phải.
                    </p>
                  ) : (
                    getFoodsByCombo(detailModalCombo.id).map((food) => (
                      <div
                        key={food.id}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <img
                            src={food.url}
                            alt={food.name}
                            className="w-8 h-8 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-800 truncate">
                              {food.name}
                            </p>
                            <p className="text-[10px] text-slate-500">
                              {formatVND(food.price)}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={detailActionLoading === food.id}
                          onClick={() =>
                            handleRemoveFoodFromDetail(detailModalCombo.id, food.id)
                          }
                          className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer shrink-0 ml-2 disabled:opacity-50"
                          title="Gỡ món khỏi Combo"
                        >
                          {detailActionLoading === food.id ? (
                            <Loader2 className="w-4 h-4 animate-spin text-rose-500" />
                          ) : (
                            <MinusCircle className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Right Column: Available Foods to Add */}
              <div className="space-y-3 pt-4 md:pt-0 border-t md:border-t-0 md:border-l border-slate-100 md:pl-4">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Thêm món lẻ vào Combo
                </h4>

                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {foods
                    .filter(
                      (f) =>
                        !getFoodsByCombo(detailModalCombo.id).some((ex) => ex.id === f.id)
                    )
                    .map((food) => (
                      <div
                        key={food.id}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-slate-200 text-xs hover:bg-slate-50 transition-colors"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <img
                            src={food.url}
                            alt={food.name}
                            className="w-8 h-8 rounded-lg object-cover border border-slate-200 bg-slate-100 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-800 truncate">
                              {food.name}
                            </p>
                            <p className="text-[10px] text-slate-500">
                              {formatVND(food.price)}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={detailActionLoading === food.id}
                          onClick={() => handleAddFoodToDetail(detailModalCombo.id, food.id)}
                          className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer shrink-0 ml-2 disabled:opacity-50"
                          title="Thêm vào Combo"
                        >
                          {detailActionLoading === food.id ? (
                            <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                          ) : (
                            <PlusCircle className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <div className="text-xs font-medium text-slate-600">
                Tổng giá món lẻ hiện tại:{' '}
                <span className="font-bold text-blue-700 text-sm">
                  {formatVND(
                    getFoodsByCombo(detailModalCombo.id).reduce((sum, f) => sum + f.price, 0)
                  )}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setDetailModalCombo(null)}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-colors cursor-pointer shadow-sm shadow-blue-500/20"
              >
                Hoàn tất
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingCombo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-sm w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-900">
                Xác nhận xóa Combo?
              </h3>
              <p className="text-xs text-slate-500">
                Bạn có chắc muốn xóa <span className="font-bold text-slate-900">"{deletingCombo.name}"</span> (ID #{deletingCombo.id})? Thao tác này sẽ gọi API <code className="bg-slate-100 px-1 py-0.5 rounded text-rose-600 font-mono">DELETE /menu/api/combo/{deletingCombo.id}</code>.
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeletingCombo(null)}
                className="w-1/2 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteConfirm}
                className="w-1/2 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs transition-colors cursor-pointer shadow-sm flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang xóa...</span>
                  </>
                ) : (
                  'Xóa ngay'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
