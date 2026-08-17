import React, { useState, useEffect } from 'react';
import {
  Layers,
  Search,
  Plus,
  Edit2,
  Trash2,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Calendar,
  X,
  RotateCw,
  Loader2,
  Eye,
  Tag,
  Hash,
} from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import type { Category } from '../../types/food';

export const CategoryList: React.FC = () => {
  const {
    categories,
    isLoadingCategories,
    categoryError,
    refetchCategories,
    addCategory,
    updateCategory,
    deleteCategory,
    getCategoryByIdFromApi,
    foods,
  } = useMenu();

  useEffect(() => {
    refetchCategories();
  }, [refetchCategories]);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  // Modal State for Add & Edit
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categoryName, setCategoryName] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Detail Modal State (GET /api/category/{id})
  const [detailCategory, setDetailCategory] = useState<Category | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  // Delete Confirm State
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);
  const [deleteErrorMsg, setDeleteErrorMsg] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  // Toast Notification
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage((curr) => (curr?.text === text ? null : curr));
    }, 4000);
  };

  // Filter Categories
  const filteredCategories = categories.filter((cat) => {
    const matchesSearch = cat.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || cat.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Calculate Metrics
  const totalCategories = categories.length;
  const activeCategories = categories.filter((c) => c.status === 'ACTIVE').length;
  const inactiveCategories = categories.filter((c) => c.status === 'INACTIVE').length;

  const handleOpenAdd = () => {
    setCategoryName('');
    setFormError('');
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (category: Category) => {
    setEditingCategory(category);
    setCategoryName(category.name);
    setFormError('');
  };

  const handleOpenDetail = async (category: Category) => {
    setIsLoadingDetail(true);
    setDetailCategory(category);
    try {
      // Call GET /api/category/{id} from backend API
      const remoteData = await getCategoryByIdFromApi(category.id);
      if (remoteData) {
        setDetailCategory(remoteData);
      }
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = categoryName.trim();
    if (!trimmed) {
      setFormError('Vui lòng nhập tên danh mục món ăn!');
      return;
    }

    setIsSubmitting(true);
    setFormError('');

    try {
      if (editingCategory) {
        // PUT /api/category/{id} (CategoryUpdateRequest)
        const res = await updateCategory(editingCategory.id, trimmed);
        if (res.success) {
          showToast(res.message || 'Sửa danh mục thành công', 'success');
          setEditingCategory(null);
          setCategoryName('');
        } else {
          setFormError(res.message || 'Không thể cập nhật danh mục!');
        }
      } else {
        // POST /api/category (CategoryCreateRequest)
        const res = await addCategory(trimmed);
        if (res.success) {
          showToast(res.message || 'Tạo danh mục thành công', 'success');
          setIsAddModalOpen(false);
          setCategoryName('');
        } else {
          setFormError(res.message || 'Không thể tạo danh mục!');
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingCategory) return;
    setIsDeleting(true);
    setDeleteErrorMsg('');

    try {
      // DELETE /api/category/{categoryId}
      const res = await deleteCategory(deletingCategory.id);
      if (res.success) {
        showToast(res.message || 'Xóa danh mục thành công', 'success');
        setDeletingCategory(null);
      } else {
        setDeleteErrorMsg(res.message || 'Không thể xóa danh mục!');
      }
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          id="category-toast-notification"
          className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border animate-in fade-in slide-in-from-top-3 duration-200 ${
            toastMessage.type === 'success'
              ? 'bg-emerald-900 text-emerald-50 border-emerald-700'
              : 'bg-rose-900 text-rose-50 border-rose-700'
          }`}
        >
          {toastMessage.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-300 shrink-0" />
          )}
          <span className="text-xs font-semibold">{toastMessage.text}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="p-1 hover:bg-black/20 rounded-md transition-colors"
          >
            <X className="w-4 h-4 text-white/80" />
          </button>
        </div>
      )}

      {/* Page Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
              <Layers className="w-3.5 h-3.5" />
              <span>CategoryController</span>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-mono text-[11px]">
              /menu/api/category
            </span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Quản lý danh mục món ăn
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">
            Tạo, cập nhật, xóa và quản lý danh sách danh mục món ăn (Lẩu & Nướng, Khai vị, Đồ uống...) kết nối trực tiếp với backend service.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            id="refresh-category-button"
            onClick={() => refetchCategories()}
            disabled={isLoadingCategories}
            className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition-all cursor-pointer shadow-xs disabled:opacity-60"
            title="Làm mới danh sách từ API"
          >
            <RotateCw
              className={`w-4 h-4 ${isLoadingCategories ? 'animate-spin text-blue-600' : ''}`}
            />
          </button>

          <button
            type="button"
            id="add-category-button"
            onClick={handleOpenAdd}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-all shadow-sm shadow-blue-500/20 active:scale-95 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm danh mục</span>
          </button>
        </div>
      </div>

      {/* Global Error Banner */}
      {categoryError && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <div>
              <p className="font-bold">Lỗi kết nối API Danh mục:</p>
              <p className="text-rose-700 mt-0.5">{categoryError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => refetchCategories()}
            className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs shrink-0 self-start sm:self-auto cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Tổng danh mục</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{totalCategories}</p>
          <p className="text-[11px] text-slate-400 mt-1 font-mono">GET /api/category</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Đang hoạt động</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{activeCategories}</p>
          <p className="text-[11px] text-emerald-600 font-medium mt-1">Sẵn sàng phục vụ thực khách</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Tạm dừng / Khóa</span>
            <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{inactiveCategories}</p>
          <p className="text-[11px] text-slate-400 mt-1">Ẩn trên menu QR & POS</p>
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            id="search-category-input"
            placeholder="Tìm theo tên danh mục..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl text-xs font-medium w-full sm:w-auto justify-center sm:justify-end">
          <button
            type="button"
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              statusFilter === 'ALL'
                ? 'bg-white text-slate-900 font-semibold shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tất cả ({totalCategories})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('ACTIVE')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              statusFilter === 'ACTIVE'
                ? 'bg-white text-emerald-700 font-semibold shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Hoạt động ({activeCategories})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('INACTIVE')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              statusFilter === 'INACTIVE'
                ? 'bg-white text-slate-700 font-semibold shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tạm dừng ({inactiveCategories})
          </button>
        </div>
      </div>

      {/* Category Table List */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {isLoadingCategories && categories.length === 0 ? (
          <div className="py-16 text-center text-slate-400 space-y-3">
            <Loader2 className="w-8 h-8 mx-auto animate-spin text-blue-600" />
            <p className="text-xs font-semibold text-slate-600">
              Đang tải danh sách danh mục từ backend...
            </p>
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="py-16 text-center text-slate-400 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center mx-auto border border-slate-100">
              <Layers className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="font-bold text-slate-700 text-sm">Chưa có danh mục món ăn nào</p>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                {searchQuery
                  ? 'Không tìm thấy danh mục phù hợp với từ khóa.'
                  : 'Bấm nút "Thêm danh mục" để tạo danh mục món ăn mới.'}
              </p>
            </div>
            {!searchQuery && (
              <button
                type="button"
                onClick={handleOpenAdd}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-colors cursor-pointer shadow-sm shadow-blue-500/20"
              >
                <Plus className="w-4 h-4" />
                <span>Tạo danh mục ngay</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-4">ID</th>
                  <th className="py-3.5 px-4">Tên danh mục (name)</th>
                  <th className="py-3.5 px-4 text-center">Số món liên kết</th>
                  <th className="py-3.5 px-4">Trạng thái (status)</th>
                  <th className="py-3.5 px-4">Ngày cập nhật</th>
                  <th className="py-3.5 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {filteredCategories.map((cat) => {
                  const foodCount = foods.filter((f) => f.categoryId === cat.id).length;

                  return (
                    <tr
                      key={cat.id}
                      id={`category-row-${cat.id}`}
                      className="hover:bg-slate-50/80 transition-colors group"
                    >
                      <td className="py-3.5 px-4 font-mono text-slate-400 text-[11px]">
                        #{cat.id}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xs shrink-0">
                            {cat.name.charAt(0).toUpperCase()}
                          </div>
                          <span className="font-bold text-slate-900">{cat.name}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                          <Tag className="w-3 h-3 text-slate-400" />
                          <span>{foodCount} món</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        {cat.status === 'ACTIVE' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-xs font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            ACTIVE
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-xs font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                            INACTIVE
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          <span>
                            {cat.updatedAt ? new Date(cat.updatedAt).toLocaleDateString('vi-VN') : '—'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            id={`view-category-${cat.id}`}
                            onClick={() => handleOpenDetail(cat)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                            title="Xem chi tiết danh mục (GET /api/category/{id})"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            id={`edit-category-${cat.id}`}
                            onClick={() => handleOpenEdit(cat)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                            title="Chỉnh sửa danh mục (PUT /api/category/{id})"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            id={`delete-category-${cat.id}`}
                            onClick={() => {
                              setDeletingCategory(cat);
                              setDeleteErrorMsg('');
                            }}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Xóa danh mục (DELETE /api/category/{categoryId})"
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
        )}
      </div>

      {/* Add / Edit Category Modal */}
      {(isAddModalOpen || editingCategory) && (
        <div
          id="category-modal-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
        >
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="space-y-0.5">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Layers className="w-5 h-5 text-blue-600" />
                  <span>
                    {editingCategory ? 'Chỉnh sửa danh mục' : 'Thêm danh mục món mới'}
                  </span>
                </h3>
                <p className="text-[11px] font-mono text-slate-400">
                  {editingCategory ? `PUT /menu/api/category/${editingCategory.id}` : 'POST /menu/api/category'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEditingCategory(null);
                }}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer"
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

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Tên danh mục món ăn (name) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  id="category-name-input"
                  placeholder="Ví dụ: Lẩu & Nướng, Đồ uống, Khai vị..."
                  value={categoryName}
                  onChange={(e) => {
                    setCategoryName(e.target.value);
                    setFormError('');
                  }}
                  disabled={isSubmitting}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
                  autoFocus
                />
                <p className="text-[11px] text-slate-400">
                  Gửi dữ liệu request payload dạng JSON: <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-slate-600">{`{ name: "${categoryName || '...'}" }`}</code>
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setEditingCategory(null);
                  }}
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  id="save-category-submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-colors cursor-pointer shadow-sm shadow-blue-500/20 disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang lưu...</span>
                    </>
                  ) : (
                    <span>{editingCategory ? 'Lưu thay đổi' : 'Tạo danh mục'}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Category Detail Modal (GET /api/category/{id}) */}
      {detailCategory && (
        <div
          id="category-detail-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
        >
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="space-y-0.5">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Layers className="w-5 h-5 text-blue-600" />
                  <span>Chi tiết danh mục</span>
                </h3>
                <p className="text-[11px] font-mono text-slate-400">
                  GET /menu/api/category/{detailCategory.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailCategory(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isLoadingDetail ? (
              <div className="py-8 text-center text-slate-400 space-y-2">
                <Loader2 className="w-6 h-6 mx-auto animate-spin text-blue-600" />
                <p className="text-xs">Đang tải thông tin từ backend...</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
                      <Hash className="w-3.5 h-3.5 text-slate-400" />
                      Mã định danh (ID)
                    </span>
                    <span className="font-mono font-bold text-slate-800 text-xs">
                      #{detailCategory.id}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-slate-400" />
                      Tên danh mục (name)
                    </span>
                    <span className="font-bold text-slate-900 text-xs">
                      {detailCategory.name}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500 font-medium">Trạng thái (status)</span>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        detailCategory.status === 'ACTIVE'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      {detailCategory.status || 'ACTIVE'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      Ngày tạo (createdAt)
                    </span>
                    <span className="text-xs text-slate-600 font-mono">
                      {detailCategory.createdAt ? new Date(detailCategory.createdAt).toLocaleString('vi-VN') : '—'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      Ngày cập nhật (updatedAt)
                    </span>
                    <span className="text-xs text-slate-600 font-mono">
                      {detailCategory.updatedAt ? new Date(detailCategory.updatedAt).toLocaleString('vi-VN') : '—'}
                    </span>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => setDetailCategory(null)}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
                  >
                    Đóng
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingCategory && (
        <div
          id="category-delete-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
        >
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-sm w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-900">
                Xác nhận xóa danh mục?
              </h3>
              <p className="text-xs text-slate-500">
                Bạn có chắc chắn muốn xóa danh mục{' '}
                <span className="font-bold text-slate-900">"{deletingCategory.name}"</span> (ID: #{deletingCategory.id})?
              </p>
              <p className="text-[11px] font-mono text-slate-400 mt-1">
                DELETE /menu/api/category/{deletingCategory.id}
              </p>
            </div>

            {deleteErrorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{deleteErrorMsg}</span>
              </div>
            )}

            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setDeletingCategory(null);
                  setDeleteErrorMsg('');
                }}
                disabled={isDeleting}
                className="w-1/2 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                id="confirm-delete-category-button"
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="w-1/2 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs transition-colors cursor-pointer shadow-sm flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                {isDeleting ? (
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
