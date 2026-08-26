import React, { useState, useEffect } from 'react';
import {
  X,
  ShoppingBag,
  User,
  MapPin,
  Clock,
  CheckCircle2,
  ChefHat,
  Plus,
  Minus,
  Trash2,
  ShieldAlert,
  Loader2,
  Edit,
  Save,
  Info,
  Lock,
  RefreshCw,
  Search,
  Ban,
  XCircle,
} from 'lucide-react';
import { useOrder } from '../../context/OrderContext';
import { useMenu } from '../../context/MenuContext';
import {
  type OrderStatus,
  ORDER_STATUS_LABELS_VI,
  ORDER_DETAIL_STATUS_LABELS_VI,
  canTransitionOrderStatus,
  type OrderWithDetails,
} from '../../types/order';

interface OrderDetailModalProps {
  orderId: number | null;
  isOpen: boolean;
  onClose: () => void;
}

interface DraftFoodItem {
  foodId: number;
  foodName: string;
  currentPrice: number;
  quantity: number;
  status: string;
}

export const OrderDetailModal: React.FC<OrderDetailModalProps> = ({
  orderId,
  isOpen,
  onClose,
}) => {
  const {
    getOrderWithDetails,
    getOrderById,
    updateOrder,
    updateOrderStatus,
    confirmOrder,
    cancelOrder,
    deleteOrder,
  } = useOrder();

  const { foods, categories, refetchFoods } = useMenu();

  // Local Order State fetched from API / Context
  const [modalOrder, setModalOrder] = useState<OrderWithDetails | null>(null);
  const [loadingOrder, setLoadingOrder] = useState<boolean>(false);

  // Edit Mode State (Requirement 3: Only edit when clicking Chỉnh sửa)
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [draftFoods, setDraftFoods] = useState<DraftFoodItem[]>([]);
  const [selectedFoodId, setSelectedFoodId] = useState<number>(0);
  const [addQty, setAddQty] = useState<number>(1);
  const [foodSearchQuery, setFoodSearchQuery] = useState<string>('');
  const [foodCategoryFilter, setFoodCategoryFilter] = useState<number | 'ALL'>('ALL');

  // Process & Feedback State
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [actionFeedback, setActionFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  // Ensure foods are loaded from API
  useEffect(() => {
    if (isOpen && foods.length === 0) {
      refetchFoods();
    }
  }, [isOpen, foods.length, refetchFoods]);

  // Effect: Fetch order details when modal opens
  useEffect(() => {
    if (isOpen && orderId) {
      setIsEditing(false);
      setActionFeedback(null);
      
      // 1. Instantly use local context order for zero-delay UI
      const local = getOrderWithDetails(orderId);
      if (local) {
        setModalOrder(local);
      }

      // 2. Fetch fresh OrderDto from backend API (GET /order/api/order/{id})
      setLoadingOrder(true);
      getOrderById(orderId)
        .then((res) => {
          if (res.success && res.mappedOrder) {
            setModalOrder(res.mappedOrder);
          }
        })
        .finally(() => {
          setLoadingOrder(false);
        });
    } else {
      setModalOrder(null);
      setIsEditing(false);
    }
  }, [isOpen, orderId, getOrderWithDetails, getOrderById]);

  // Active available foods for selection
  const availableFoods = foods.filter((f) => !f.status || f.status === 'ACTIVE');

  // Filter available foods by search query and category
  const filteredAvailableFoods = availableFoods.filter((food) => {
    const matchesCategory = foodCategoryFilter === 'ALL' || food.categoryId === foodCategoryFilter;
    const catName = categories.find((c) => c.id === food.categoryId)?.name || '';
    const query = foodSearchQuery.trim().toLowerCase();
    const matchesSearch = !query || 
      food.name.toLowerCase().includes(query) ||
      catName.toLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  });

  // Sync selected food default when filtered available foods change
  useEffect(() => {
    if (filteredAvailableFoods.length > 0) {
      if (!selectedFoodId || !filteredAvailableFoods.some((f) => f.id === selectedFoodId)) {
        setSelectedFoodId(filteredAvailableFoods[0].id);
      }
    }
  }, [filteredAvailableFoods, selectedFoodId]);

  if (!isOpen || !orderId) return null;

  // Fallback if order is missing
  const activeOrder = modalOrder || getOrderWithDetails(orderId);
  if (!activeOrder) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="bg-white p-6 rounded-2xl shadow-xl max-w-md w-full text-center space-y-4">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
          <p className="text-sm font-bold text-slate-700">Đang tải dữ liệu đơn hàng #{orderId}...</p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 text-slate-800 rounded-xl font-bold text-xs"
          >
            Đóng
          </button>
        </div>
      </div>
    );
  }

  // Requirement 4: From WAITING onwards, order is view-only (trạng thái WAITING trở đi chỉ có thể xem)
  const isEditable = activeOrder.status === 'WAIT_CONFIRM';

  // Toggle Edit Mode handler
  const handleStartEditing = () => {
    if (!isEditable) return;
    setIsEditing(true);
    setActionFeedback(null);

    // Populate draft foods from active order details
    const initialDraft: DraftFoodItem[] = (activeOrder.details || []).map((d) => ({
      foodId: d.foodId,
      foodName: d.foodName,
      currentPrice: d.currentPrice,
      quantity: d.quantity,
      status: d.status,
    }));
    setDraftFoods(initialDraft);
    if (availableFoods.length > 0) {
      setSelectedFoodId(availableFoods[0].id);
    }
    setAddQty(1);
    setFoodSearchQuery('');
    setFoodCategoryFilter('ALL');
  };

  // Cancel Edit Mode
  const handleCancelEditing = () => {
    setIsEditing(false);
    setDraftFoods([]);
    setActionFeedback(null);
    setFoodSearchQuery('');
    setFoodCategoryFilter('ALL');
  };

  // Add Food in Edit Mode
  const handleAddFoodToDraft = (e: React.FormEvent) => {
    e.preventDefault();
    setActionFeedback(null);

    const targetFood = foods.find((f) => f.id === Number(selectedFoodId));
    if (!targetFood) {
      setActionFeedback({ type: 'error', msg: 'Vui lòng chọn món ăn hợp lệ.' });
      return;
    }

    setDraftFoods((prev) => {
      const idx = prev.findIndex((item) => item.foodName === targetFood.name || item.foodId === targetFood.id);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          quantity: updated[idx].quantity + addQty,
        };
        return updated;
      } else {
        return [
          ...prev,
          {
            foodId: targetFood.id,
            foodName: targetFood.name,
            currentPrice: targetFood.price,
            quantity: addQty,
            status: 'WAIT_CONFIRM',
          },
        ];
      }
    });

    setActionFeedback({ type: 'success', msg: `Đã thêm ${addQty}x ${targetFood.name} vào danh sách chỉnh sửa.` });
    setAddQty(1);
  };

  // Modify Quantity in Draft
  const handleUpdateDraftQuantity = (foodName: string, delta: number) => {
    setDraftFoods((prev) =>
      prev
        .map((item) => {
          if (item.foodName === foodName) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter((item): item is DraftFoodItem => item !== null)
    );
  };

  // Remove Item from Draft
  const handleRemoveDraftItem = (foodName: string) => {
    setDraftFoods((prev) => prev.filter((item) => item.foodName !== foodName));
  };

  // Calculated Live Total Price in Edit Mode
  const draftTotalPrice = draftFoods.reduce(
    (sum, item) => sum + item.currentPrice * item.quantity,
    0
  );

  // Save changes via API PUT /order/api/order (@PutMapping update in order-api.md)
  const handleSaveOrderChanges = async () => {
    if (draftFoods.length === 0) {
      if (!confirm('Danh sách món ăn rỗng. Bạn có chắc muốn xóa toàn bộ món ăn trong đơn này không?')) {
        return;
      }
    }

    setIsSaving(true);
    setActionFeedback(null);

    try {
      const res = await updateOrder({
        id: activeOrder.id,
        customerPhone: activeOrder.customerPhone,
        customerName: activeOrder.customerName,
        totalPrice: draftTotalPrice,
        foods: draftFoods.map((f) => ({
          id: f.foodId,
          foodName: f.foodName,
          currentPrice: f.currentPrice,
          quantity: f.quantity,
        })),
        tableId: activeOrder.tableId,
        floorId: activeOrder.floorId,
        restaurantId: activeOrder.restaurantId,
        status: activeOrder.status,
      });

      if (res.success) {
        setActionFeedback({
          type: 'success',
          msg: 'Cập nhật đơn món thành công! (API PUT /order/api/order)',
        });
        setIsEditing(false);

        // Update local modal order state
        const updatedDetails = draftFoods.map((f, idx) => ({
          orderId: activeOrder.id,
          foodId: f.foodId || idx + 1,
          foodName: f.foodName,
          quantity: f.quantity,
          currentPrice: f.currentPrice,
          status: (f.status as any) || 'WAIT_CONFIRM',
        }));

        setModalOrder({
          ...activeOrder,
          totalPrice: draftTotalPrice,
          details: updatedDetails,
          updatedAt: new Date().toISOString(),
        });
      } else {
        setActionFeedback({
          type: 'error',
          msg: res.message || 'Cập nhật đơn món thất bại từ máy chủ.',
        });
      }
    } catch (err: any) {
      setActionFeedback({
        type: 'error',
        msg: err?.message || 'Có lỗi xảy ra khi gọi API cập nhật đơn món.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Status transition handler
  const handleOrderStatusTransition = async (targetStatus: OrderStatus | 'CONFIRM') => {
    setActionFeedback(null);
    setIsSaving(true);
    try {
      let res;
      if (targetStatus === 'CONFIRM' || activeOrder.status === 'WAIT_CONFIRM') {
        res = await confirmOrder(activeOrder.id);
      } else {
        res = await updateOrderStatus(activeOrder.id, targetStatus as OrderStatus);
      }
      if (res.success) {
        setActionFeedback({
          type: 'success',
          msg: res.message || 'Xác nhận đơn món thành công! (API POST /order/api/order/confirm)',
        });
        const refreshed = await getOrderById(activeOrder.id);
        if (refreshed.success && refreshed.mappedOrder) {
          setModalOrder(refreshed.mappedOrder);
        } else {
          setModalOrder((prev) => (prev ? { ...prev, status: 'WAITING' } : null));
        }
      } else {
        setActionFeedback({
          type: 'error',
          msg: res.message || 'Thao tác trạng thái đơn thất bại!',
        });
      }
    } catch (err: any) {
      setActionFeedback({
        type: 'error',
        msg: err?.message || 'Có lỗi xảy ra khi xác nhận đơn món.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Cancel Order handler (Calls DELETE /order/api/order/{id} - @DeleteMapping("/{id}") in order-api.md)
  const handleCancelOrder = async () => {
    if (!activeOrder) return;
    if (
      !confirm(
        `Bạn có chắc chắn muốn hủy đơn hàng #${activeOrder.id}?`
      )
    ) {
      return;
    }
    setIsSaving(true);
    setActionFeedback(null);
    try {
      const res = await deleteOrder(activeOrder.id);
      if (res.success) {
        alert(res.message || `Đã hủy đơn hàng #${activeOrder.id} thành công.`);
        onClose();
      } else {
        setActionFeedback({
          type: 'error',
          msg: res.message || 'Hủy đơn hàng thất bại từ máy chủ.',
        });
      }
    } catch (err: any) {
      setActionFeedback({
        type: 'error',
        msg: err?.message || 'Lỗi khi gọi API hủy đơn hàng.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Helper badge for OrderStatus
  const getOrderStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'WAIT_CONFIRM':
        return (
          <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold border border-amber-300">
            Chờ xác nhận (WAIT_CONFIRM)
          </span>
        );
      case 'COOKING':
      case 'WAITING':
        return (
          <span className="px-3 py-1 rounded-full bg-orange-100 text-orange-900 text-xs font-bold border border-orange-300">
            Đang nấu (COOKING)
          </span>
        );
      case 'COOKED':
        return (
          <span className="px-3 py-1 rounded-full bg-teal-100 text-teal-900 text-xs font-bold border border-teal-300">
            Đã nấu xong (COOKED)
          </span>
        );
      case 'PENDING':
        return (
          <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-900 text-xs font-bold border border-blue-300">
            Chờ thanh toán (PENDING)
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-bold border border-emerald-300">
            Đã hoàn thành (COMPLETED)
          </span>
        );
      case 'CANCELED':
        return (
          <span className="px-3 py-1 rounded-full bg-rose-100 text-rose-900 text-xs font-bold border border-rose-300">
            Đã hủy (CANCELED)
          </span>
        );
      default:
        return (
          <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-800 text-xs font-bold border border-slate-200">
            {status}
          </span>
        );
    }
  };

  // Helper badge for OrderDetailStatus (WAIT_CONFIRM, COOKING, COOKED, SOLD_OUT) - Strictly Read-Only
  const renderDetailStatusBadge = (status: string) => {
    switch (status) {
      case 'WAIT_CONFIRM':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold border border-amber-300">
            <Clock className="w-3 h-3 text-amber-600" />
            <span>Chờ xác nhận (WAIT_CONFIRM)</span>
          </span>
        );
      case 'COOKING':
      case 'WAITING':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-100 text-orange-900 text-[11px] font-bold border border-orange-300">
            <ChefHat className="w-3 h-3 text-orange-600" />
            <span>Đang nấu (COOKING)</span>
          </span>
        );
      case 'COOKED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-teal-100 text-teal-900 text-[11px] font-bold border border-teal-300">
            <CheckCircle2 className="w-3 h-3 text-teal-600" />
            <span>Đã nấu xong (COOKED)</span>
          </span>
        );
      case 'SOLD_OUT':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-100 text-rose-900 text-[11px] font-bold border border-rose-300">
            <ShieldAlert className="w-3 h-3 text-rose-600" />
            <span>Hết món (SOLD_OUT)</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 text-[11px] font-bold border border-slate-200">
            <span>{ORDER_DETAIL_STATUS_LABELS_VI[status] || status || 'Chờ xác nhận'}</span>
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white w-full max-w-5xl rounded-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[92vh] overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold shadow-md">
              #{activeOrder.id}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight">Chi tiết đơn hàng #{activeOrder.id}</h2>
                {getOrderStatusBadge(activeOrder.status)}
              </div>
              <p className="text-xs text-slate-300">
                {activeOrder.restaurantName} • {activeOrder.floorName} • {activeOrder.tableName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Feedback Alert */}
        {actionFeedback && (
          <div
            className={`px-6 py-2.5 text-xs font-semibold flex items-center justify-between ${
              actionFeedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-b border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-b border-rose-200'
            }`}
          >
            <span>{actionFeedback.msg}</span>
            <button
              type="button"
              onClick={() => setActionFeedback(null)}
              className="hover:underline text-[10px] cursor-pointer"
            >
              Đóng
            </button>
          </div>
        )}

        {/* Notice Banner based on Requirement */}
        {!isEditable ? (
          <div className="px-6 py-2.5 bg-amber-50 border-b border-amber-200 text-amber-900 text-xs font-bold flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Trạng thái <strong>{ORDER_STATUS_LABELS_VI[activeOrder.status] || activeOrder.status}</strong>: Chỉ có thể xem chi tiết món.
            </span>
          </div>
        ) : (
          <div className="px-6 py-2.5 bg-blue-50 border-b border-blue-200 text-blue-900 text-xs font-semibold flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-blue-600 shrink-0" />
              <span>
                Đơn hàng ở trạng thái <strong>Chờ xác nhận (WAIT_CONFIRM)</strong>. Nhấn <strong>Xác nhận</strong> để duyệt đơn hoặc nhấn <strong>Chỉnh sửa món</strong> để thay đổi danh sách món ăn.
              </span>
            </div>
          </div>
        )}

        {/* Body Content */}
        <div className="p-6 overflow-y-auto space-y-6 bg-slate-50/50">
          {/* Customer & Location Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div className="space-y-0.5">
              <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                <User className="w-3 h-3" /> Khách hàng
              </span>
              <p className="text-xs font-bold text-slate-800">{activeOrder.customerName || 'Khách tại bàn'}</p>
              <p className="text-[11px] text-slate-500">{activeOrder.customerPhone || 'Không có SĐT'}</p>
            </div>

            <div className="space-y-0.5">
              <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                <MapPin className="w-3 h-3" /> Vị trí bàn
              </span>
              <p className="text-xs font-bold text-slate-800">{activeOrder.tableName}</p>
              <p className="text-[11px] text-slate-500">{activeOrder.floorName}</p>
            </div>

            <div className="space-y-0.5">
              <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                <Clock className="w-3 h-3" /> Thời gian khởi tạo
              </span>
              <p className="text-xs font-bold text-slate-800">
                {new Date(activeOrder.createdAt).toLocaleTimeString('vi-VN', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
              <p className="text-[11px] text-slate-500">
                {new Date(activeOrder.createdAt).toLocaleDateString('vi-VN')}
              </p>
            </div>

            <div className="space-y-0.5">
              <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                <ShoppingBag className="w-3 h-3" /> Tổng tiền đơn
              </span>
              <p className="text-base font-black text-blue-600">
                {(isEditing ? draftTotalPrice : activeOrder.totalPrice || 0).toLocaleString('vi-VN')} đ
              </p>
              <p className="text-[11px] text-slate-500">
                {(isEditing ? draftFoods : activeOrder.details || []).length} món ăn
              </p>
            </div>
          </div>

          {/* Dish List & Edit Workflow Section */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            {/* Dish List Header & Main Edit Button */}
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ChefHat className="w-4 h-4 text-blue-600" />
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Danh sách món ăn ({isEditing ? draftFoods.length : (activeOrder.details || []).length} món)
                </h3>
                {loadingOrder && <RefreshCw className="w-3.5 h-3.5 text-blue-500 animate-spin" />}
              </div>

              {/* Requirement 3: Clicking Edit button enables edit mode. Requirement 4: WAITING onwards only view */}
              {isEditable && !isEditing && (
                <button
                  type="button"
                  onClick={handleStartEditing}
                  className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                >
                  <Edit className="w-3.5 h-3.5" />
                  <span>Chỉnh sửa món</span>
                </button>
              )}

              {isEditing && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveOrderChanges}
                    disabled={isSaving}
                    className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    <span>Lưu thay đổi (API PUT)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelEditing}
                    disabled={isSaving}
                    className="px-3.5 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
                  >
                    Hủy bỏ
                  </button>
                </div>
              )}
            </div>

            {/* In Edit Mode: Add Food Form with Search and Category Filter */}
            {isEditing && (
              <form
                onSubmit={handleAddFoodToDraft}
                className="p-4 bg-gradient-to-r from-blue-50/90 to-slate-50 border-b border-blue-200 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <p className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                    <Plus className="w-4 h-4 text-blue-600" />
                    <span>Thêm món ăn mới vào đơn hàng:</span>
                  </p>
                  <span className="text-[11px] text-slate-500">
                    {filteredAvailableFoods.length === availableFoods.length ? (
                      `Tổng số: ${availableFoods.length} món ăn`
                    ) : (
                      <span className="font-semibold text-blue-700">
                        Tìm thấy {filteredAvailableFoods.length} / {availableFoods.length} món
                      </span>
                    )}
                  </span>
                </div>

                {/* Search Bar & Category Filter */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Tìm kiếm tên món ăn hoặc danh mục..."
                      value={foodSearchQuery}
                      onChange={(e) => setFoodSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-8 py-2 bg-white border border-blue-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs"
                    />
                    {foodSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setFoodSearchQuery('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                        title="Xóa tìm kiếm"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {categories.length > 0 && (
                    <div className="sm:w-48">
                      <select
                        value={foodCategoryFilter}
                        onChange={(e) => setFoodCategoryFilter(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
                        className="w-full px-3 py-2 bg-white border border-blue-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs cursor-pointer"
                      >
                        <option value="ALL">Tất cả danh mục</option>
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* Food Select, Quantity, and Add Action */}
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <div className="flex-1 min-w-[240px]">
                    <select
                      value={selectedFoodId}
                      onChange={(e) => setSelectedFoodId(Number(e.target.value))}
                      disabled={filteredAvailableFoods.length === 0}
                      className="w-full px-3 py-2 bg-white border border-blue-300 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs disabled:bg-slate-100 disabled:text-slate-400"
                    >
                      {filteredAvailableFoods.length === 0 ? (
                        <option value={0}>
                          {foodSearchQuery ? 'Không tìm thấy món phù hợp' : 'Không có món ăn khả dụng'}
                        </option>
                      ) : (
                        filteredAvailableFoods.map((f) => {
                          const cat = categories.find((c) => c.id === f.categoryId);
                          return (
                            <option key={f.id} value={f.id}>
                              {cat ? `[${cat.name}] ` : ''}{f.name} — {f.price.toLocaleString('vi-VN')} đ
                            </option>
                          );
                        })
                      )}
                    </select>
                  </div>

                  {/* Quantity Stepper */}
                  <div className="flex items-center bg-white border border-blue-300 rounded-xl shadow-2xs overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setAddQty((q) => Math.max(1, q - 1))}
                      className="p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      min="1"
                      max="99"
                      value={addQty}
                      onChange={(e) => setAddQty(Math.max(1, Number(e.target.value)))}
                      className="w-12 text-xs font-bold text-slate-800 text-center focus:outline-none py-1.5"
                    />
                    <button
                      type="button"
                      onClick={() => setAddQty((q) => q + 1)}
                      className="p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={filteredAvailableFoods.length === 0}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Thêm vào đơn</span>
                  </button>

                  {(foodSearchQuery || foodCategoryFilter !== 'ALL') && (
                    <button
                      type="button"
                      onClick={() => {
                        setFoodSearchQuery('');
                        setFoodCategoryFilter('ALL');
                      }}
                      className="px-3 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold text-xs rounded-xl cursor-pointer transition-colors"
                      title="Đặt lại bộ lọc tìm kiếm"
                    >
                      Đặt lại
                    </button>
                  )}
                </div>
              </form>
            )}

            {/* Table View: Display or Edit Foods */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100/80 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">STT</th>
                    <th className="px-4 py-3">Tên món ăn</th>
                    <th className="px-4 py-3 text-center">Đơn giá</th>
                    <th className="px-4 py-3 text-center">Số lượng</th>
                    <th className="px-4 py-3 text-right">Thành tiền</th>
                    <th className="px-4 py-3 text-center">Trạng thái món (Chỉ đọc)</th>
                    {isEditing && <th className="px-4 py-3 text-center">Thao tác xóa</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {isEditing ? (
                    /* EDIT MODE ROWS */
                    draftFoods.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-slate-400 italic">
                          Chưa có món ăn nào trong danh sách. Hãy chọn món bên trên để thêm vào.
                        </td>
                      </tr>
                    ) : (
                      draftFoods.map((item, idx) => (
                        <tr key={item.foodName || idx} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-3 font-semibold text-slate-400">{idx + 1}</td>
                          <td className="px-4 py-3 font-bold text-slate-800">{item.foodName}</td>
                          <td className="px-4 py-3 text-center text-slate-600 font-medium">
                            {item.currentPrice.toLocaleString('vi-VN')} đ
                          </td>
                          <td className="px-4 py-3 text-center">
                            <div className="inline-flex items-center border border-slate-300 rounded-lg overflow-hidden bg-white shadow-2xs">
                              <button
                                type="button"
                                onClick={() => handleUpdateDraftQuantity(item.foodName, -1)}
                                className="p-1 hover:bg-slate-100 text-slate-700 cursor-pointer"
                                title="Giảm số lượng"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="px-2.5 text-xs font-black text-slate-900 min-w-[24px] text-center">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleUpdateDraftQuantity(item.foodName, 1)}
                                className="p-1 hover:bg-slate-100 text-slate-700 cursor-pointer"
                                title="Tăng số lượng"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-black text-blue-600">
                            {(item.currentPrice * item.quantity).toLocaleString('vi-VN')} đ
                          </td>
                          <td className="px-4 py-3 text-center">
                            {renderDetailStatusBadge(item.status || 'WAIT_CONFIRM')}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveDraftItem(item.foodName)}
                              className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="Xóa món khỏi đơn"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )
                  ) : (
                    /* VIEW MODE ROWS (Requirement: Read-only dish status) */
                    (!activeOrder.details || activeOrder.details.length === 0) ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-slate-400 italic">
                          Chưa có dữ liệu món ăn trong đơn hàng này.
                        </td>
                      </tr>
                    ) : (
                      activeOrder.details.map((detail, idx) => (
                        <tr key={detail.foodName || idx} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-3 font-semibold text-slate-400">{idx + 1}</td>
                          <td className="px-4 py-3 font-bold text-slate-800">{detail.foodName}</td>
                          <td className="px-4 py-3 text-center text-slate-600 font-medium">
                            {detail.currentPrice.toLocaleString('vi-VN')} đ
                          </td>
                          <td className="px-4 py-3 text-center font-extrabold text-slate-900">
                            x{detail.quantity}
                          </td>
                          <td className="px-4 py-3 text-right font-black text-slate-900">
                            {(detail.currentPrice * detail.quantity).toLocaleString('vi-VN')} đ
                          </td>
                          <td className="px-4 py-3 text-center">
                            {renderDetailStatusBadge(detail.status)}
                          </td>
                        </tr>
                      ))
                    )
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Order Status Transition & Cancel/Delete Order Actions Banner */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-3">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              <span>Thao tác đơn hàng (Chuyển trạng thái / Hủy đơn)</span>
            </h3>

            {activeOrder.status === 'CANCELED' ? (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-xs text-rose-800">
                <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>
                  <strong>Đơn hàng đã bị hủy (CANCELED):</strong> Thông tin đơn và các món ăn vẫn được lưu giữ trong cơ sở dữ liệu để tra cứu lịch sử.
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                {activeOrder.status === 'WAIT_CONFIRM' ? (
                  <button
                    type="button"
                    onClick={() => handleOrderStatusTransition('CONFIRM')}
                    disabled={isSaving}
                    className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    title="Xác nhận đơn món qua API POST /order/api/order/confirm?orderId=..."
                  >
                    {isSaving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    <span>Xác nhận</span>
                  </button>
                ) : (
                  canTransitionOrderStatus(activeOrder.status, 'COOKING') && (
                    <button
                      type="button"
                      onClick={() => handleOrderStatusTransition('COOKING')}
                      disabled={isSaving}
                      className="px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <ChefHat className="w-4 h-4" />
                      <span>Chuyển sang Đang nấu (COOKING)</span>
                    </button>
                  )
                )}

                {canTransitionOrderStatus(activeOrder.status, 'COMPLETED') && (
                  <button
                    type="button"
                    onClick={() => handleOrderStatusTransition('COMPLETED')}
                    disabled={isSaving}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Hoàn thành đơn hàng (COMPLETED)</span>
                  </button>
                )}

                {/* Cancel order button: Sets status to CANCELED, keeps DB record */}
                <button
                  type="button"
                  onClick={handleCancelOrder}
                  disabled={isSaving}
                  className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  title="Hủy đơn hàng"
                >
                  <Ban className="w-4 h-4" />
                  <span>Hủy đơn đặt món</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <div className="text-xs text-slate-500 font-medium">
            Cập nhật lần cuối:{' '}
            <span className="font-bold text-slate-800">
              {new Date(activeOrder.updatedAt || activeOrder.createdAt).toLocaleTimeString('vi-VN')} -{' '}
              {new Date(activeOrder.createdAt).toLocaleDateString('vi-VN')}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {isEditing && (
              <button
                type="button"
                onClick={handleSaveOrderChanges}
                disabled={isSaving}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer shadow-sm disabled:opacity-50 flex items-center gap-1.5"
              >
                {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Lưu thay đổi</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-200/60 font-bold text-xs text-slate-700 cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
