import React, { useState, useEffect, useCallback } from 'react';
import {
  ShoppingBag,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  Trash2,
  Store,
  User,
  Phone,
  ChefHat,
  Eye,
  RefreshCw,
  MapPin,
  AlertTriangle,
  Loader2,
  RotateCcw,
  CreditCard,
  UtensilsCrossed,
  Layers,
  Check,
  AlertCircle,
  Table as TableIcon,
} from 'lucide-react';
import { useOrder } from '../../context/OrderContext';
import { useRestaurant } from '../../context/RestaurantContext';
import type { OrderStatus, OrderWithDetails, OrderDetail } from '../../types/order';
import { CreateOrderModal } from './CreateOrderModal';
import { OrderDetailModal } from './OrderDetailModal';
import { TablePaymentModal } from './TablePaymentModal';

export const OrderList: React.FC = () => {
  const {
    orders,
    loading: isOrdersLoading,
    error: orderError,
    refreshOrders,
    confirmOrder,
    completeOrder,
    deleteOrder,
    getOrdersByCustomerPhone,
    getOrdersByTableApiCall,
  } = useOrder();

  const {
    restaurants,
    floors,
    tables,
    selectedRestaurantId,
    setSelectedRestaurantId,
    refreshRestaurants,
    refreshFloors,
    refreshTables,
  } = useRestaurant();

  useEffect(() => {
    if (restaurants.length === 0) refreshRestaurants();
    if (floors.length === 0) refreshFloors();
    if (tables.length === 0) refreshTables();
  }, [refreshRestaurants, refreshFloors, refreshTables, restaurants.length, floors.length, tables.length]);

  // Primary Step State: Restaurant -> Floor -> Table
  const [selectedFloorId, setSelectedFloorId] = useState<number | null>(null);
  const [selectedTableId, setSelectedTableId] = useState<number | null>(null);

  // Table specific orders from API GET /order/api/order/table?tableId=...
  const [tableOrders, setTableOrders] = useState<OrderWithDetails[]>([]);
  const [isTableOrdersLoading, setIsTableOrdersLoading] = useState<boolean>(false);
  const [tableOrdersError, setTableOrdersError] = useState<string | null>(null);

  // View tabs: "TABLE_FLOW" (Nhà hàng -> Tầng -> Chọn bàn -> Đơn món & Thanh toán) or "ALL_ORDERS" (Tra cứu toàn bộ)
  const [activeTab, setActiveTab] = useState<'TABLE_FLOW' | 'ALL_ORDERS'>('TABLE_FLOW');

  // Filter state for ALL_ORDERS tab
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<OrderStatus | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [phoneSearchOrders, setPhoneSearchOrders] = useState<any[] | null>(null);
  const [isSearchingPhone, setIsSearchingPhone] = useState<boolean>(false);

  // Modals & Action Notifications
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [detailOrderId, setDetailOrderId] = useState<number | null>(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState<boolean>(false);
  const [actionFeedback, setActionFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [confirmingOrderId, setConfirmingOrderId] = useState<number | null>(null);
  const [deletingOrderId, setDeletingOrderId] = useState<number | null>(null);

  // Active restaurant object
  const currentRestaurant = restaurants.find((r) => r.id === selectedRestaurantId) || restaurants[0];

  // Available floors for current restaurant
  const currentRestaurantFloors = floors.filter(
    (f) => currentRestaurant && f.restaurantId === currentRestaurant.id
  );

  // Auto select first floor if not selected
  useEffect(() => {
    if (currentRestaurantFloors.length > 0 && !selectedFloorId) {
      setSelectedFloorId(currentRestaurantFloors[0].id);
    } else if (currentRestaurantFloors.length > 0 && selectedFloorId) {
      const exists = currentRestaurantFloors.some((f) => f.id === selectedFloorId);
      if (!exists) {
        setSelectedFloorId(currentRestaurantFloors[0].id);
      }
    }
  }, [currentRestaurantFloors, selectedFloorId]);

  // Selected floor object
  const currentFloor = currentRestaurantFloors.find((f) => f.id === selectedFloorId) || null;

  // Available tables for current floor
  const currentFloorTables = tables.filter((t) => {
    if (!currentRestaurant) return false;
    if (t.restaurantId && t.restaurantId !== currentRestaurant.id) return false;
    if (!currentFloor) return false;
    return t.floorId === currentFloor.id || t.floorId === currentFloor.index;
  });

  // Selected table object
  const currentTable = currentFloorTables.find((t) => t.id === selectedTableId) || null;

  // Helper mapper to transform backend OrderDto into structured OrderWithDetails
  const mapDtoToOrderWithDetails = useCallback(
    (dto: any, index: number = 0): OrderWithDetails => {
      const orderId = dto.id || index + 1;
      const table = tables.find((t) => t.id === dto.tableId) || currentTable;
      const rawFloorId = dto.floorId || table?.floorId || currentFloor?.id || 0;
      const floor = floors.find((f) => f.id === rawFloorId || f.index === rawFloorId) || currentFloor;
      const effectiveFloorId = floor ? floor.id : rawFloorId;
      const restaurant =
        restaurants.find((r) => r.id === (dto.restaurantId || table?.restaurantId || floor?.restaurantId)) ||
        currentRestaurant;

      const details: OrderDetail[] = (dto.orderDetailDtos || dto.details || []).map((d: any, idx: number) => ({
        orderId,
        foodId: idx + 1,
        foodName: d.foodName,
        quantity: d.quantity,
        currentPrice: d.currentPrice || d.price || 0,
        status: d.status || 'WAIT_CONFIRM',
      }));

      const computedTotal =
        dto.totalPrice ?? details.reduce((sum, item) => sum + item.currentPrice * item.quantity, 0);

      return {
        id: orderId,
        customerPhone: dto.customerPhone || '',
        customerName: dto.customerName || 'Khách tại bàn',
        tableId: dto.tableId || currentTable?.id || 0,
        floorId: effectiveFloorId,
        restaurantId: restaurant ? restaurant.id : 0,
        totalPrice: computedTotal,
        status: (dto.status as OrderStatus) || 'WAIT_CONFIRM',
        createdAt: dto.createdAt || new Date().toISOString(),
        updatedAt: dto.createdAt || new Date().toISOString(),
        details,
        tableName: table ? `Bàn ${table.tableNumber || table.index}` : dto.tableId ? `Bàn #${dto.tableId}` : 'Bàn chưa xếp',
        floorName: floor ? floor.name || `Tầng ${floor.index}` : effectiveFloorId ? `Tầng #${effectiveFloorId}` : 'Chưa chọn tầng',
        restaurantName: restaurant ? restaurant.name : 'Cơ sở',
      };
    },
    [tables, floors, restaurants, currentTable, currentFloor, currentRestaurant]
  );

  // Fetch orders for the selected table via API @GetMapping("/table") (GET /order/api/order/table?tableId=...)
  const fetchOrdersForSelectedTable = useCallback(
    async (tableId: number) => {
      setIsTableOrdersLoading(true);
      setTableOrdersError(null);
      try {
        const floorIdParam = currentFloor ? currentFloor.id : 0;
        const resIdParam = currentRestaurant ? currentRestaurant.id : 0;

        const res = await getOrdersByTableApiCall(tableId, floorIdParam, resIdParam);
        if (res.success && res.data) {
          const mapped = res.data.map((dto, idx) => mapDtoToOrderWithDetails(dto, idx));
          setTableOrders(mapped);
        } else {
          // Fallback: match from globally fetched orders for this table if any
          const matchedFromGlobal = orders.filter((o) => o.tableId === tableId);
          setTableOrders(matchedFromGlobal);
        }
      } catch (err: any) {
        console.error(`Lỗi khi tải đơn món của bàn #${tableId}:`, err);
        // Fallback to locally loaded orders
        const matchedFromGlobal = orders.filter((o) => o.tableId === tableId);
        setTableOrders(matchedFromGlobal);
        setTableOrdersError(err?.message || 'Không thể tải đơn món từ máy chủ API.');
      } finally {
        setIsTableOrdersLoading(false);
      }
    },
    [currentFloor, currentRestaurant, getOrdersByTableApiCall, mapDtoToOrderWithDetails, orders]
  );

  // When selectedTableId changes, trigger fetch
  useEffect(() => {
    if (selectedTableId) {
      fetchOrdersForSelectedTable(selectedTableId);
    } else {
      setTableOrders([]);
    }
  }, [selectedTableId, fetchOrdersForSelectedTable]);

  // When global orders refresh and we have a selected table, update table orders
  useEffect(() => {
    if (selectedTableId && orders.length > 0) {
      const matched = orders.filter((o) => o.tableId === selectedTableId);
      if (matched.length > 0 && tableOrders.length === 0) {
        setTableOrders(matched);
      }
    }
  }, [orders, selectedTableId, tableOrders.length]);

  // ==========================================
  // PAYMENT READINESS CHECK (KIỂM TRA FRONTEND)
  // ==========================================
  // Check if any order in this table has status WAIT_CONFIRM or COOKING
  // or any dish inside has status WAIT_CONFIRM or COOKING
  const hasWaitConfirmOrders = tableOrders.some(
    (o) => o.status === 'WAIT_CONFIRM' || (o.details || []).some((d) => d.status === 'WAIT_CONFIRM')
  );
  const hasCookingOrders = tableOrders.some(
    (o) =>
      o.status === 'COOKING' ||
      o.status === 'WAITING' ||
      (o.details || []).some((d) => d.status === 'COOKING' || d.status === 'WAIT_CONFIRM')
  );

  // Can NOT pay if there are WAIT_CONFIRM or COOKING orders, or if there are 0 orders
  const hasBlockingOrders = hasWaitConfirmOrders || hasCookingOrders;
  const isPaymentReady = tableOrders.length > 0 && !hasBlockingOrders;

  // Actions for Order
  const handleConfirmAction = async (id: number) => {
    setActionFeedback(null);
    setConfirmingOrderId(id);
    try {
      const res = await confirmOrder(id);
      if (res.success) {
        setActionFeedback({
          type: 'success',
          msg: res.message || 'Xác nhận đơn món thành công! (API POST /order/api/order/confirm)',
        });
        if (selectedTableId) fetchOrdersForSelectedTable(selectedTableId);
      } else {
        setActionFeedback({ type: 'error', msg: res.message || 'Xác nhận đơn món thất bại!' });
      }
    } finally {
      setConfirmingOrderId(null);
    }
  };

  const handleCompleteAction = async (id: number) => {
    setActionFeedback(null);
    const res = await completeOrder(id);
    if (res.success) {
      setActionFeedback({ type: 'success', msg: res.message || 'Hoàn thành đơn hàng thành công!' });
      if (selectedTableId) fetchOrdersForSelectedTable(selectedTableId);
    } else {
      setActionFeedback({ type: 'error', msg: res.message || 'Hoàn thành đơn hàng thất bại!' });
    }
  };

  const handleDeleteAction = async (id: number) => {
    if (
      !confirm(
        `Bạn có chắc chắn muốn xóa/hủy đơn hàng #${id}? (Thao tác này sẽ hủy đơn món khỏi hệ thống và cho phép giải phóng bàn để thanh toán)`
      )
    )
      return;
    setActionFeedback(null);
    setDeletingOrderId(id);
    try {
      const res = await deleteOrder(id);
      if (res.success) {
        setActionFeedback({
          type: 'success',
          msg: res.message || `Đã hủy/xóa đơn hàng #${id} thành công!`,
        });
        // Remove locally from table orders
        setTableOrders((prev) => prev.filter((o) => o.id !== id));
        if (selectedTableId) fetchOrdersForSelectedTable(selectedTableId);
      } else {
        setActionFeedback({ type: 'error', msg: res.message || `Hủy đơn hàng #${id} thất bại!` });
      }
    } finally {
      setDeletingOrderId(null);
    }
  };

  // Handle phone search
  const handlePhoneSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setPhoneSearchOrders(null);
      return;
    }

    if (/^[0-9+\s-]{8,}$/.test(searchQuery.trim())) {
      setIsSearchingPhone(true);
      setActionFeedback(null);
      const res = await getOrdersByCustomerPhone(searchQuery.trim());
      setIsSearchingPhone(false);

      if (res.success && res.data) {
        setPhoneSearchOrders(res.data);
      } else {
        setActionFeedback({
          type: 'error',
          msg: res.message || 'Không tìm thấy đơn món của số điện thoại này.',
        });
      }
    }
  };

  const handleResetFilters = () => {
    setSelectedStatusFilter('ALL');
    setSearchQuery('');
    setPhoneSearchOrders(null);
  };

  // Status badge styling helper
  const renderStatusBadge = (status: OrderStatus | string) => {
    switch (status) {
      case 'WAIT_CONFIRM':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold border border-amber-300">
            <Clock className="w-3 h-3 text-amber-600" />
            Chờ xác nhận
          </span>
        );
      case 'COOKING':
      case 'WAITING':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-900 text-[11px] font-bold border border-orange-300">
            <ChefHat className="w-3 h-3 text-orange-600" />
            Đang nấu
          </span>
        );
      case 'COOKED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-900 text-[11px] font-bold border border-teal-300">
            <CheckCircle2 className="w-3 h-3 text-teal-600" />
            Đã nấu xong
          </span>
        );
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-900 text-[11px] font-bold border border-blue-300">
            <Clock className="w-3 h-3 text-blue-600" />
            Chờ thanh toán
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[11px] font-bold border border-emerald-300">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            Đã hoàn thành
          </span>
        );
      case 'CANCELED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-900 text-[11px] font-bold border border-rose-300">
            <XCircle className="w-3 h-3 text-rose-600" />
            Đã hủy
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800 text-[11px] font-bold border border-slate-200">
            {status}
          </span>
        );
    }
  };

  const renderDishStatusBadge = (status: string) => {
    switch (status) {
      case 'WAIT_CONFIRM':
        return (
          <span className="text-[9px] px-1.5 py-0.2 bg-amber-100 text-amber-800 border border-amber-200 rounded font-bold">
            Chờ xác nhận
          </span>
        );
      case 'COOKING':
      case 'WAITING':
        return (
          <span className="text-[9px] px-1.5 py-0.2 bg-orange-100 text-orange-800 border border-orange-200 rounded font-bold">
            Đang nấu
          </span>
        );
      case 'COOKED':
        return (
          <span className="text-[9px] px-1.5 py-0.2 bg-teal-100 text-teal-800 border border-teal-200 rounded font-bold">
            Đã nấu xong
          </span>
        );
      case 'SOLD_OUT':
        return (
          <span className="text-[9px] px-1.5 py-0.2 bg-rose-100 text-rose-800 border border-rose-200 rounded font-bold">
            Hết món
          </span>
        );
      default:
        return (
          <span className="text-[9px] px-1.5 py-0.2 bg-slate-100 text-slate-700 border border-slate-200 rounded font-semibold">
            {status || 'Chờ'}
          </span>
        );
    }
  };

  // Table status badge
  const renderTableStatusBadge = (status: string) => {
    switch (status) {
      case 'OCCUPIED':
        return (
          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold border border-amber-300">
            Đang phục vụ
          </span>
        );
      case 'RESERVED':
        return (
          <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-bold border border-blue-300">
            Đã đặt trước
          </span>
        );
      case 'DIRTY':
        return (
          <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 text-[10px] font-bold border border-orange-300">
            Cần dọn
          </span>
        );
      case 'BLOCKED':
        return (
          <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold border border-rose-300">
            Tạm khóa
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold border border-emerald-300">
            Bàn trống
          </span>
        );
    }
  };

  // Filtered orders logic for ALL_ORDERS tab
  const sourceOrders = phoneSearchOrders ? phoneSearchOrders : orders;
  const filteredOrders = sourceOrders.filter((order) => {
    if (selectedRestaurantId && order.restaurantId && order.restaurantId !== selectedRestaurantId) {
      return false;
    }
    if (selectedStatusFilter !== 'ALL') {
      if (selectedStatusFilter === 'COOKING') {
        if (order.status !== 'COOKING' && order.status !== 'WAITING') return false;
      } else if (order.status !== selectedStatusFilter) {
        return false;
      }
    }
    if (searchQuery.trim() && !phoneSearchOrders) {
      const q = searchQuery.toLowerCase();
      const matchId = (order.id || '').toString().includes(q);
      const matchName = (order.customerName || '').toLowerCase().includes(q);
      const matchPhone = (order.customerPhone || '').toLowerCase().includes(q);
      const matchTable = (order.tableName || '').toLowerCase().includes(q);
      if (!matchId && !matchName && !matchPhone && !matchTable) return false;
    }
    return true;
  });

  const totalTableAmount = tableOrders.reduce((sum, o) => sum + (o.totalPrice || 0), 0);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Top Banner & Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Phân hệ Đặt món Admin (API GET /order/api/order/table)</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Quản lý Đơn Đặt Món
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">
            Chọn <strong>Nhà hàng → Tầng → Danh sách bàn</strong> để theo dõi đơn đặt món và kiểm tra điều kiện thanh toán theo từng bàn.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              refreshOrders();
              if (selectedTableId) fetchOrdersForSelectedTable(selectedTableId);
            }}
            title="Làm mới dữ liệu từ API"
            className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-semibold"
          >
            <RefreshCw className={`w-4 h-4 ${isOrdersLoading || isTableOrdersLoading ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-all shadow-md shadow-blue-500/20 flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo đơn mới (POST /order)</span>
          </button>
        </div>
      </div>

      {/* Action / API Feedback Alert */}
      {actionFeedback && (
        <div
          className={`p-4 rounded-xl text-xs font-bold flex items-center justify-between animate-in fade-in duration-150 ${
            actionFeedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          <span>{actionFeedback.msg}</span>
          <button type="button" onClick={() => setActionFeedback(null)} className="underline cursor-pointer">
            Đóng
          </button>
        </div>
      )}

      {/* Server Error Banner */}
      {orderError && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">Lỗi kết nối API máy chủ backend:</p>
            <p className="font-mono text-[11px] bg-rose-100/60 p-2 rounded-lg text-rose-900">{orderError}</p>
          </div>
        </div>
      )}

      {/* Mode Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('TABLE_FLOW')}
          className={`px-4 py-2.5 rounded-xl font-black text-xs transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'TABLE_FLOW'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <TableIcon className="w-4 h-4" />
          <span>Theo Nhà Hàng & Tầng & Bàn (Chính)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('ALL_ORDERS')}
          className={`px-4 py-2.5 rounded-xl font-bold text-xs transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'ALL_ORDERS'
              ? 'bg-slate-900 text-white shadow-md'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Tất cả đơn hàng / Tra cứu nhanh ({orders.length})</span>
        </button>
      </div>

      {activeTab === 'TABLE_FLOW' ? (
        /* ======================================================== */
        /* PRIMARY WORKFLOW: RESTAURANT -> FLOOR -> TABLE -> ORDERS */
        /* ======================================================== */
        <div className="space-y-6">
          {/* Step 1 & 2: Chọn Nhà Hàng & Chọn Tầng */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Select Restaurant */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Store className="w-4 h-4 text-blue-600" />
                  <span>1. Chọn Nhà Hàng / Cơ Sở:</span>
                </label>
                <div className="relative">
                  <select
                    value={currentRestaurant?.id || ''}
                    onChange={(e) => {
                      const newResId = Number(e.target.value);
                      setSelectedRestaurantId(newResId);
                      setSelectedFloorId(null);
                      setSelectedTableId(null);
                    }}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
                  >
                    {restaurants.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} - {r.address}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Select Floor */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-purple-600" />
                  <span>2. Chọn Tầng:</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {currentRestaurantFloors.length === 0 ? (
                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500 w-full">
                      Cơ sở này chưa có tầng nào.
                    </div>
                  ) : (
                    currentRestaurantFloors.map((floor) => {
                      const countTablesOnFloor = tables.filter(
                        (t) =>
                          (t.restaurantId === currentRestaurant?.id || !t.restaurantId) &&
                          (t.floorId === floor.id || t.floorId === floor.index)
                      ).length;

                      const isSelected = selectedFloorId === floor.id;
                      return (
                        <button
                          key={floor.id}
                          type="button"
                          onClick={() => {
                            setSelectedFloorId(floor.id);
                            setSelectedTableId(null);
                          }}
                          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer border ${
                            isSelected
                              ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          <span>{floor.name || `Tầng ${floor.index}`}</span>
                          <span
                            className={`px-1.5 py-0.2 rounded-md text-[10px] font-black ${
                              isSelected ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {countTablesOnFloor} bàn
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Step 3: Hiện Danh Sách Bàn Của Tầng */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <TableIcon className="w-4 h-4 text-blue-600" />
                  <span>3. Danh sách bàn tại {currentFloor ? currentFloor.name || `Tầng ${currentFloor.index}` : 'Tầng'} ({currentFloorTables.length} bàn)</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Nhấp vào một bàn bên dưới để xem chi tiết các đơn đặt món theo API <code className="bg-slate-100 px-1 py-0.2 rounded text-[11px] font-mono text-blue-700">@GetMapping("/table")</code>
                </p>
              </div>

              {selectedTableId && (
                <button
                  type="button"
                  onClick={() => setSelectedTableId(null)}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 underline cursor-pointer"
                >
                  Bỏ chọn bàn
                </button>
              )}
            </div>

            {currentFloorTables.length === 0 ? (
              <div className="py-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 space-y-1">
                <TableIcon className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-600">Tầng này hiện chưa có bàn nào.</p>
                <p className="text-[11px] text-slate-400">Vui lòng thêm bàn tại phân hệ Quản lý Nhà Hàng / Bàn ăn.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {currentFloorTables.map((table) => {
                  const isSelected = selectedTableId === table.id;

                  // Check if table has any orders in global list
                  const matchedOrders = orders.filter((o) => o.tableId === table.id);
                  const countOrders = matchedOrders.length;
                  const hasCooking = matchedOrders.some(
                    (o) => o.status === 'COOKING' || o.status === 'WAITING' || o.status === 'WAIT_CONFIRM'
                  );

                  return (
                    <button
                      key={table.id}
                      type="button"
                      onClick={() => setSelectedTableId(table.id)}
                      className={`p-3.5 rounded-2xl border text-left transition-all relative flex flex-col justify-between gap-2 cursor-pointer ${
                        isSelected
                          ? 'bg-blue-50/90 border-blue-500 ring-2 ring-blue-500/30 shadow-md'
                          : 'bg-slate-50/70 hover:bg-slate-100/90 border-slate-200 hover:border-slate-300 shadow-2xs'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-1.5">
                          <span className={`w-2.5 h-2.5 rounded-full ${
                            table.status === 'OCCUPIED' ? 'bg-amber-500' :
                            table.status === 'RESERVED' ? 'bg-blue-500' :
                            table.status === 'DIRTY' ? 'bg-orange-500' :
                            table.status === 'BLOCKED' ? 'bg-rose-500' : 'bg-emerald-500'
                          }`} />
                          <span className="font-black text-sm text-slate-900">
                            Bàn {table.tableNumber || table.index}
                          </span>
                        </div>
                        {isSelected && (
                          <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </div>

                      <div className="space-y-1 text-xs">
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span>Sức chứa:</span>
                          <span className="font-bold text-slate-700">{table.maxPerson || 4} người</span>
                        </div>

                        <div className="flex items-center justify-between">
                          {renderTableStatusBadge(table.status)}
                          {countOrders > 0 && (
                            <span className={`text-[10px] font-extrabold px-1.5 py-0.2 rounded ${
                              hasCooking ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                            }`}>
                              {countOrders} đơn
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Step 4: Chi Tiết Đơn Món Của Bàn Được Chọn & Nút Thanh Toán */}
          {selectedTableId ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden space-y-4 p-5 sm:p-6 animate-in fade-in zoom-in-98 duration-150">
              {/* Selected Table Action Bar */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xl font-black text-slate-900">
                      Bàn #{currentTable?.tableNumber || currentTable?.index}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 text-xs font-bold">
                      {currentFloor ? currentFloor.name || `Tầng ${currentFloor.index}` : 'Tầng'}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                      {currentRestaurant?.name || 'Cơ sở'}
                    </span>
                    {currentTable && renderTableStatusBadge(currentTable.status)}
                  </div>
                  <p className="text-xs text-slate-500">
                    Đang hiển thị danh sách đơn đặt món lấy từ API <code className="bg-slate-100 px-1 py-0.2 rounded font-mono text-blue-700">GET /order/api/order/table?tableId={selectedTableId}</code>
                  </p>
                </div>

                {/* Right Actions: Payment Button & Create Order Button */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsCreateModalOpen(true)}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Plus className="w-4 h-4 text-blue-600" />
                    <span>Thêm đơn cho bàn này</span>
                  </button>

                  {/* ======================================================== */}
                  {/* NÚT THANH TOÁN (KIỂM TRA FRONTEND WAIT_CONFIRM & COOKING) */}
                  {/* ======================================================== */}
                  <button
                    type="button"
                    disabled={!isPaymentReady}
                    onClick={() => setIsPaymentModalOpen(true)}
                    title={
                      tableOrders.length === 0
                        ? 'Bàn chưa có đơn món nào để thanh toán'
                        : hasBlockingOrders
                        ? 'Chưa thể thanh toán: Có đơn đang Chờ xác nhận hoặc Đang nấu. Vui lòng hoàn tất hoặc hủy các đơn chưa phục vụ.'
                        : 'Bàn sẵn sàng thanh toán'
                    }
                    className={`px-5 py-2.5 rounded-xl font-black text-xs flex items-center gap-2 transition-all shadow-md cursor-pointer ${
                      isPaymentReady
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/25 ring-2 ring-emerald-400/40'
                        : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed shadow-none'
                    }`}
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>
                      {isPaymentReady
                        ? `Thanh toán (${totalTableAmount.toLocaleString('vi-VN')} đ)`
                        : hasBlockingOrders
                        ? 'Chưa thể thanh toán'
                        : 'Thanh toán (0 đ)'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Payment Blocking Alert Banner */}
              {hasBlockingOrders && (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3 text-xs text-amber-950">
                  <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-bold text-amber-900">
                      ⚠️ Bàn này đang có đơn/món ở trạng thái &quot;Chờ xác nhận&quot; (WAIT_CONFIRM) hoặc &quot;Đang nấu&quot; (COOKING). Chưa thể tiến hành thanh toán!
                    </p>
                    <p className="text-slate-700 text-[11px]">
                      💡 Nhân viên có thể thực hiện thao tác <strong className="text-rose-700">Hủy đơn (Xóa đơn)</strong> đối với các đơn món chưa chế biến khỏi hệ thống, hoặc bấm <strong className="text-amber-800">Xác nhận / Hoàn thành</strong> để tiếp tục thanh toán.
                    </p>
                  </div>
                </div>
              )}

              {/* Table Orders Loading */}
              {isTableOrdersLoading && (
                <div className="py-12 text-center space-y-3 bg-slate-50 rounded-2xl border border-slate-100">
                  <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
                  <p className="text-xs font-bold text-slate-600">
                    Đang tải danh sách đơn món của Bàn #{currentTable?.tableNumber || currentTable?.index} từ API...
                  </p>
                </div>
              )}

              {/* Table Orders Error Banner */}
              {tableOrdersError && !isTableOrdersLoading && (
                <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-medium flex items-center justify-between">
                  <span>{tableOrdersError}</span>
                  <button
                    type="button"
                    onClick={() => selectedTableId && fetchOrdersForSelectedTable(selectedTableId)}
                    className="underline font-bold"
                  >
                    Thử lại
                  </button>
                </div>
              )}

              {/* Table Orders Empty State */}
              {!isTableOrdersLoading && tableOrders.length === 0 && (
                <div className="py-12 bg-slate-50/70 rounded-2xl border border-dashed border-slate-200 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-white text-slate-400 flex items-center justify-center mx-auto border border-slate-200 shadow-2xs">
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-slate-800">
                      Bàn #{currentTable?.tableNumber || currentTable?.index} hiện chưa có đơn đặt món nào
                    </h4>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto">
                      Khách tại bàn chưa gọi món hoặc các đơn trước đó đã hoàn tất thanh toán.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsCreateModalOpen(true)}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tạo đơn đặt món mới</span>
                  </button>
                </div>
              )}

              {/* List of Orders for the selected table */}
              {!isTableOrdersLoading && tableOrders.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <UtensilsCrossed className="w-3.5 h-3.5 text-blue-600" />
                      <span>Các đơn món tại bàn ({tableOrders.length} đơn)</span>
                    </h4>
                    <span className="text-xs font-bold text-slate-600">
                      Tổng tiền bàn: <span className="text-blue-600 font-black">{totalTableAmount.toLocaleString('vi-VN')} đ</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {tableOrders.map((order, idx) => (
                      <div
                        key={order.id || idx}
                        className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden"
                      >
                        {/* Order Header */}
                        <div className="p-4 bg-slate-50/80 border-b border-slate-200/80 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-sm text-slate-900">#ORD-{order.id}</span>
                            <span className="text-[11px] text-slate-500">
                              {order.createdAt
                                ? new Date(order.createdAt).toLocaleTimeString('vi-VN', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : ''}
                            </span>
                          </div>
                          {renderStatusBadge(order.status)}
                        </div>

                        {/* Order Body */}
                        <div className="p-4 space-y-3 flex-1">
                          {/* Customer info */}
                          <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-100">
                            <div className="space-y-0.5">
                              <p className="font-bold text-slate-800 flex items-center gap-1">
                                <User className="w-3.5 h-3.5 text-slate-400" />
                                <span>{order.customerName || 'Khách tại bàn'}</span>
                              </p>
                              <p className="text-[11px] text-slate-500 flex items-center gap-1">
                                <Phone className="w-3 h-3 text-slate-400" />
                                <span>{order.customerPhone || 'Không có SĐT'}</span>
                              </p>
                            </div>
                          </div>

                          {/* Dishes list */}
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                              Món ăn ({(order.details || []).length})
                            </p>
                            <div className="space-y-1 max-h-32 overflow-y-auto pr-1">
                              {(order.details || []).map((item: any, i: number) => (
                                <div
                                  key={i}
                                  className="flex items-center justify-between text-xs py-0.5 text-slate-700"
                                >
                                  <span className="font-medium truncate max-w-[170px]">
                                    {item.foodName}
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-bold text-slate-900">x{item.quantity}</span>
                                    {renderDishStatusBadge(item.status)}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Order Footer & Action Buttons */}
                        <div className="p-4 bg-slate-50/50 border-t border-slate-200/80 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-500">Thành tiền đơn:</span>
                            <span className="text-base font-black text-blue-600">
                              {(order.totalPrice || 0).toLocaleString('vi-VN')} đ
                            </span>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200/60">
                            {/* Confirm Button if WAIT_CONFIRM */}
                            {order.status === 'WAIT_CONFIRM' && (
                              <button
                                type="button"
                                onClick={() => handleConfirmAction(order.id)}
                                disabled={confirmingOrderId === order.id}
                                className="py-1.5 px-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold text-xs transition-colors flex items-center justify-center gap-1 cursor-pointer"
                                title="Xác nhận đơn món (POST /order/api/order/confirm)"
                              >
                                {confirmingOrderId === order.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                )}
                                <span>{confirmingOrderId === order.id ? 'Đang xác nhận...' : 'Xác nhận'}</span>
                              </button>
                            )}

                            {/* Complete Button if PENDING */}
                            {order.status === 'PENDING' && (
                              <button
                                type="button"
                                onClick={() => handleCompleteAction(order.id)}
                                className="py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors flex items-center justify-center gap-1 cursor-pointer"
                                title="Hoàn thành đơn hàng"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Hoàn thành</span>
                              </button>
                            )}

                            {/* DELETE / CANCEL ORDER BUTTON - ALWAYS AVAILABLE FOR ANY STATUS */}
                            <button
                              type="button"
                              onClick={() => handleDeleteAction(order.id)}
                              disabled={deletingOrderId === order.id}
                              className="py-1.5 px-2.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs transition-colors flex items-center justify-center gap-1 cursor-pointer"
                              title="Hủy / Xóa đơn món này khỏi bàn"
                            >
                              {deletingOrderId === order.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="w-3.5 h-3.5" />
                              )}
                              <span>Hủy đơn</span>
                            </button>

                            {/* Detail Button */}
                            <button
                              type="button"
                              onClick={() => setDetailOrderId(order.id)}
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
                              title="Xem chi tiết đơn món"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Instruction Prompt when no table is selected */
            <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                <TableIcon className="w-6 h-6" />
              </div>
              <h4 className="text-base font-black text-slate-800">
                Hãy chọn một bàn ở danh sách trên
              </h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Hệ thống sẽ tải chi tiết các đơn đặt món của bàn đã chọn qua API <code className="bg-slate-100 px-1 py-0.2 rounded font-mono text-blue-700">@GetMapping(&quot;/table&quot;)</code> và tự động kiểm tra điều kiện thanh toán.
              </p>
            </div>
          )}
        </div>
      ) : (
        /* ======================================================== */
        /* SECONDARY TAB: ALL ORDERS GLOBAL SEARCH & TABLE OVERVIEW */
        /* ======================================================== */
        <div className="space-y-4">
          {/* Top Search & Primary Selectors */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Search Input */}
              <form onSubmit={handlePhoneSearch} className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Tìm theo Mã đơn, Tên KH, SĐT, Bàn..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (!e.target.value.trim()) setPhoneSearchOrders(null);
                  }}
                  className="w-full pl-9 pr-24 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
                <button
                  type="submit"
                  disabled={isSearchingPhone}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] rounded-lg cursor-pointer flex items-center gap-1 disabled:opacity-50"
                >
                  {isSearchingPhone ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Tra SĐT'}
                </button>
              </form>

              <div className="flex items-center gap-2">
                {/* Reset Filters */}
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Đặt lại</span>
                </button>
              </div>
            </div>

            {/* Status Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none border-t border-slate-100 pt-3">
              {[
                { id: 'ALL', label: 'Tất cả' },
                { id: 'WAIT_CONFIRM', label: 'Chờ xác nhận' },
                { id: 'COOKING', label: 'Đang nấu' },
                { id: 'COOKED', label: 'Đã nấu xong' },
                { id: 'PENDING', label: 'Chờ thanh toán' },
                { id: 'COMPLETED', label: 'Hoàn thành' },
                { id: 'CANCELED', label: 'Đã hủy' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedStatusFilter(tab.id as OrderStatus | 'ALL')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedStatusFilter === tab.id
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Grid / List of All Orders */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredOrders.map((order, index) => (
              <div
                key={order.id || index}
                className="bg-white rounded-2xl border border-slate-200/90 hover:border-slate-300 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden"
              >
                <div className="p-4 bg-slate-50/70 border-b border-slate-200/80 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-sm text-slate-900">#ORD-{order.id}</span>
                    <span className="px-2 py-0.5 bg-slate-200/80 rounded-md text-[11px] font-bold text-slate-700">
                      {order.tableName || `Bàn #${order.tableId || '?'}`}
                    </span>
                  </div>
                  {renderStatusBadge(order.status)}
                </div>

                <div className="p-4 space-y-3 flex-1">
                  <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-100">
                    <div className="space-y-0.5">
                      <p className="font-bold text-slate-800 flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span>{order.customerName || 'Khách tại bàn'}</span>
                      </p>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1">
                        <Phone className="w-3 h-3 text-slate-400" />
                        <span>{order.customerPhone || 'Không có SĐT'}</span>
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1 max-h-24 overflow-y-auto">
                    {(order.details || order.orderDetailDtos || []).map((item: any, i: number) => (
                      <div key={i} className="flex justify-between text-xs py-0.5 text-slate-700">
                        <span className="font-medium truncate max-w-[180px]">{item.foodName}</span>
                        <span className="font-bold">x{item.quantity}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-4 bg-slate-50/50 border-t border-slate-200/80 flex items-center justify-between">
                  <span className="text-base font-black text-blue-600">
                    {(order.totalPrice || 0).toLocaleString('vi-VN')} đ
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDeleteAction(order.id)}
                      className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                      title="Hủy đơn"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDetailOrderId(order.id)}
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODALS */}
      {/* Create Order Modal */}
      <CreateOrderModal
        isOpen={isCreateModalOpen}
        onClose={() => {
          setIsCreateModalOpen(false);
          refreshOrders();
          if (selectedTableId) fetchOrdersForSelectedTable(selectedTableId);
        }}
        initialRestaurantId={currentRestaurant?.id}
        initialFloorId={currentFloor?.id}
        initialTableId={currentTable?.id}
      />

      {/* Order Detail Modal */}
      <OrderDetailModal
        orderId={detailOrderId}
        isOpen={!!detailOrderId}
        onClose={() => {
          setDetailOrderId(null);
          refreshOrders();
          if (selectedTableId) fetchOrdersForSelectedTable(selectedTableId);
        }}
      />

      {/* Table Payment Modal */}
      <TablePaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        table={currentTable}
        floor={currentFloor}
        restaurant={currentRestaurant || null}
        orders={tableOrders}
      />
    </div>
  );
};
