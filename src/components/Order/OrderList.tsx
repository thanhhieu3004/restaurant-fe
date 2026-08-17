import React, { useState, useEffect } from 'react';
import {
  ShoppingBag,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  Store,
  User,
  Phone,
  ChefHat,
  Eye,
  Printer,
  Grid,
  List as ListIcon,
  RefreshCw,
  MapPin,
} from 'lucide-react';
import { useOrder } from '../../context/OrderContext';
import { useRestaurant } from '../../context/RestaurantContext';
import type { OrderStatus } from '../../types/order';
import { CreateOrderModal } from './CreateOrderModal';
import { OrderDetailModal } from './OrderDetailModal';
import { OrderReceiptModal } from './OrderReceiptModal';

export const OrderList: React.FC = () => {
  const {
    orders,
    updateOrderStatus,
    getOrderWithDetails,
    resetToDefaultOrderData,
  } = useOrder();

  const { restaurants, floors, selectedRestaurantId, setSelectedRestaurantId, refreshRestaurants, refreshFloors } = useRestaurant();

  useEffect(() => {
    if (restaurants.length === 0) refreshRestaurants();
    if (floors.length === 0) refreshFloors();
  }, [refreshRestaurants, refreshFloors, restaurants.length, floors.length]);

  // Filters
  const [selectedStatus, setSelectedStatus] = useState<OrderStatus | 'ALL'>('ALL');
  const [selectedFloorId, setSelectedFloorId] = useState<number | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [detailOrderId, setDetailOrderId] = useState<number | null>(null);
  const [receiptOrderId, setReceiptOrderId] = useState<number | null>(null);

  // Enriched list
  const allEnrichedOrders = orders.map((o) => getOrderWithDetails(o.id)!).filter(Boolean);

  // Filtered orders logic
  const filteredOrders = allEnrichedOrders.filter((order) => {
    // Restaurant filter
    if (selectedRestaurantId && order.restaurantId !== selectedRestaurantId) return false;

    // Floor filter
    if (selectedFloorId !== 'ALL' && order.floorId !== selectedFloorId) return false;

    // Status filter
    if (selectedStatus !== 'ALL' && order.status !== selectedStatus) return false;

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchId = order.id.toString().includes(q);
      const matchName = order.customerName.toLowerCase().includes(q);
      const matchPhone = order.customerPhone.toLowerCase().includes(q);
      const matchTable = (order.tableName || '').toLowerCase().includes(q);
      return matchId || matchName || matchPhone || matchTable;
    }

    return true;
  });

  // Analytics Metrics
  const restaurantOrders = allEnrichedOrders.filter(
    (o) => !selectedRestaurantId || o.restaurantId === selectedRestaurantId
  );
  const waitingCount = restaurantOrders.filter((o) => o.status === 'WAITING').length;
  const pendingCount = restaurantOrders.filter((o) => o.status === 'PENDING').length;
  const completedCount = restaurantOrders.filter((o) => o.status === 'COMPLETED').length;
  const canceledCount = restaurantOrders.filter((o) => o.status === 'CANCELED').length;
  const totalRevenue = restaurantOrders
    .filter((o) => o.status === 'COMPLETED')
    .reduce((sum, o) => sum + o.totalPrice, 0);

  // Status badge styling helper
  const renderStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'WAIT_CONFIRM':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold border border-amber-200">
            <Clock className="w-3 h-3" />
            Chờ xác nhận
          </span>
        );
      case 'WAITING':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-yellow-100 text-yellow-800 text-[11px] font-bold border border-yellow-200">
            <Clock className="w-3 h-3" />
            Đang chờ tiếp nhận
          </span>
        );
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[11px] font-bold border border-blue-200">
            <ChefHat className="w-3 h-3" />
            Đang chuẩn bị & Phục vụ
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" />
            Đã hoàn thành
          </span>
        );
      case 'CANCELED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[11px] font-bold border border-rose-200">
            <XCircle className="w-3 h-3" />
            Đã hủy
          </span>
        );
    }
  };

  const currentRestaurantFloors = floors.filter(
    (f) => !selectedRestaurantId || f.restaurantId === selectedRestaurantId
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Top Banner & Main Action */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Phân hệ Đặt món tại bàn (Order Management)</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Quản lý Đơn Đặt Món
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">
            Theo dõi danh sách đơn hàng, quy trình chuyển trạng thái Order Entity (WAITING → PENDING → COMPLETED / CANCELED) và chi tiết món ăn Bếp KDS.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={resetToDefaultOrderData}
            title="Khôi phục dữ liệu đơn mẫu"
            className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-all shadow-md shadow-blue-500/20 flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo đơn mới (POS Order)</span>
          </button>
        </div>
      </div>

      {/* Analytics Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <p className="text-[11px] font-semibold text-slate-500 uppercase">Tổng số đơn</p>
          <p className="text-xl font-black text-slate-900 mt-1">{restaurantOrders.length} đơn</p>
          <p className="text-[11px] text-slate-400 mt-1">Toàn bộ cơ sở</p>
        </div>

        <div className="bg-amber-50/70 p-4 rounded-xl border border-amber-200 shadow-2xs">
          <p className="text-[11px] font-semibold text-amber-800 uppercase">Chờ xác nhận (WAITING)</p>
          <p className="text-xl font-black text-amber-900 mt-1">{waitingCount} đơn</p>
          <p className="text-[11px] text-amber-700 mt-1">Cần bếp/phục vụ xử lý</p>
        </div>

        <div className="bg-blue-50/70 p-4 rounded-xl border border-blue-200 shadow-2xs">
          <p className="text-[11px] font-semibold text-blue-800 uppercase">Đang phục vụ (PENDING)</p>
          <p className="text-xl font-black text-blue-900 mt-1">{pendingCount} đơn</p>
          <p className="text-[11px] text-blue-700 mt-1">Đang ăn tại bàn</p>
        </div>

        <div className="bg-emerald-50/70 p-4 rounded-xl border border-emerald-200 shadow-2xs">
          <p className="text-[11px] font-semibold text-emerald-800 uppercase">Doanh thu hoàn thành</p>
          <p className="text-xl font-black text-emerald-900 mt-1">
            {(totalRevenue / 1000).toLocaleString('vi-VN')}k đ
          </p>
          <p className="text-[11px] text-emerald-700 mt-1">{completedCount} đơn COMPLETED</p>
        </div>

        <div className="bg-rose-50/70 p-4 rounded-xl border border-rose-200 shadow-2xs col-span-2 lg:col-span-1">
          <p className="text-[11px] font-semibold text-rose-800 uppercase">Đã hủy (CANCELED)</p>
          <p className="text-xl font-black text-rose-900 mt-1">{canceledCount} đơn</p>
          <p className="text-[11px] text-rose-700 mt-1">Đơn không phục vụ</p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
        {/* Top Filter Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm theo Mã đơn, Tên khách, SĐT, Số bàn..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Restaurant Selector */}
            <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium">
              <Store className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <select
                value={selectedRestaurantId}
                onChange={(e) => {
                  setSelectedRestaurantId(Number(e.target.value));
                  setSelectedFloorId('ALL');
                }}
                className="bg-transparent font-semibold text-slate-800 focus:outline-none cursor-pointer"
              >
                {restaurants.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Floor Selector */}
            <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium">
              <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <select
                value={selectedFloorId}
                onChange={(e) =>
                  setSelectedFloorId(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))
                }
                className="bg-transparent font-semibold text-slate-800 focus:outline-none cursor-pointer"
              >
                <option value="ALL">Tất cả các tầng</option>
                {currentRestaurantFloors.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Grid / Table View Switcher */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/80">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Lưới thẻ</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <ListIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Bảng hàng</span>
              </button>
            </div>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none border-t border-slate-100 pt-3">
          {[
            { id: 'ALL', label: 'Tất cả trạng thái', count: restaurantOrders.length },
            { id: 'WAITING', label: 'WAITING (Chờ xác nhận)', count: waitingCount },
            { id: 'PENDING', label: 'PENDING (Đang phục vụ)', count: pendingCount },
            { id: 'COMPLETED', label: 'COMPLETED (Hoàn thành)', count: completedCount },
            { id: 'CANCELED', label: 'CANCELED (Đã hủy)', count: canceledCount },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedStatus(tab.id as OrderStatus | 'ALL')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                selectedStatus === tab.id
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.2 text-[10px] rounded-full font-bold ${
                  selectedStatus === tab.id ? 'bg-slate-700 text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Orders List / Grid View */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div className="max-w-md mx-auto space-y-1">
            <h3 className="text-base font-bold text-slate-800">Không tìm thấy đơn hàng nào</h3>
            <p className="text-xs text-slate-500">
              Thử thay đổi bộ lọc trạng thái, tìm kiếm hoặc bấm nút "Tạo đơn mới" để thêm đơn POS.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo đơn hàng mới</span>
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID CARDS VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredOrders.map((order) => (
            <div
              key={order.id}
              className="bg-white rounded-2xl border border-slate-200/90 hover:border-slate-300 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden"
            >
              {/* Card Header */}
              <div className="p-4 bg-slate-50/70 border-b border-slate-200/80 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-sm text-slate-900">#ORD-{order.id}</span>
                  <span className="px-2 py-0.5 bg-slate-200/80 rounded-md text-[11px] font-bold text-slate-700">
                    {order.tableName}
                  </span>
                </div>
                {renderStatusBadge(order.status)}
              </div>

              {/* Card Body */}
              <div className="p-4 space-y-3 flex-1">
                {/* Customer Meta */}
                <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-100">
                  <div className="space-y-0.5">
                    <p className="font-bold text-slate-800 flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span>{order.customerName}</span>
                    </p>
                    <p className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Phone className="w-3 h-3 text-slate-400" />
                      <span>{order.customerPhone}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block">Thời gian tạo</span>
                    <span className="text-[11px] font-bold text-slate-700">
                      {new Date(order.createdAt).toLocaleTimeString('vi-VN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>

                {/* Ordered Items Preview */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Danh sách món ăn ({order.details.length})
                  </p>
                  <div className="space-y-1 max-h-32 overflow-y-auto pr-1">
                    {order.details.map((item) => (
                      <div
                        key={item.foodId}
                        className="flex items-center justify-between text-xs py-0.5 text-slate-700"
                      >
                        <span className="font-medium truncate max-w-[180px]">
                          {item.foodName}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-900">x{item.quantity}</span>
                          <span
                            className={`text-[9px] px-1.5 py-0.2 rounded font-semibold ${
                              item.status === 'COOKED'
                                ? 'bg-emerald-100 text-emerald-800'
                                : item.status === 'COOKING'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {item.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Card Footer Price & Quick Actions */}
              <div className="p-4 bg-slate-50/50 border-t border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">Tổng tiền đơn:</span>
                  <span className="text-base font-black text-blue-600">
                    {order.totalPrice.toLocaleString('vi-VN')} đ
                  </span>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2 pt-1 border-t border-slate-200/60">
                  {order.status === 'WAITING' && (
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(order.id, 'PENDING')}
                      className="flex-1 py-1.5 px-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-colors flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Xác nhận PENDING</span>
                    </button>
                  )}

                  {order.status === 'PENDING' && (
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(order.id, 'COMPLETED')}
                      className="flex-1 py-1.5 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Thanh toán</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setDetailOrderId(order.id)}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-200/60 text-slate-700 font-bold text-xs transition-colors flex items-center gap-1 cursor-pointer"
                    title="Xem chi tiết"
                  >
                    <Eye className="w-4 h-4 text-slate-600" />
                    <span className="hidden sm:inline">Chi tiết</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setReceiptOrderId(order.id)}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-200/60 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
                    title="In hoá đơn"
                  >
                    <Printer className="w-4 h-4 text-slate-600" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Mã đơn</th>
                  <th className="px-4 py-3">Khách hàng</th>
                  <th className="px-4 py-3">Vị trí bàn</th>
                  <th className="px-4 py-3 text-center">Số món</th>
                  <th className="px-4 py-3 text-right">Tổng tiền</th>
                  <th className="px-4 py-3 text-center">Trạng thái</th>
                  <th className="px-4 py-3 text-center">Thời gian</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-extrabold text-slate-900">
                      #ORD-{order.id}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-800">{order.customerName}</p>
                      <p className="text-[11px] text-slate-500">{order.customerPhone}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-800">{order.tableName}</p>
                      <p className="text-[11px] text-slate-500">{order.floorName}</p>
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-slate-700">
                      {order.details.length} món
                    </td>
                    <td className="px-4 py-3 text-right font-extrabold text-blue-600">
                      {order.totalPrice.toLocaleString('vi-VN')} đ
                    </td>
                    <td className="px-4 py-3 text-center">
                      {renderStatusBadge(order.status)}
                    </td>
                    <td className="px-4 py-3 text-center text-slate-500">
                      {new Date(order.createdAt).toLocaleTimeString('vi-VN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-4 py-3 text-right space-x-1">
                      <button
                        type="button"
                        onClick={() => setDetailOrderId(order.id)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] cursor-pointer"
                      >
                        Chi tiết
                      </button>
                      <button
                        type="button"
                        onClick={() => setReceiptOrderId(order.id)}
                        className="px-2 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-[11px] cursor-pointer"
                      >
                        In bill
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modals */}
      <CreateOrderModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />

      <OrderDetailModal
        orderId={detailOrderId}
        isOpen={!!detailOrderId}
        onClose={() => setDetailOrderId(null)}
        onOpenReceipt={(id) => {
          setDetailOrderId(null);
          setReceiptOrderId(id);
        }}
      />

      <OrderReceiptModal
        orderId={receiptOrderId}
        isOpen={!!receiptOrderId}
        onClose={() => setReceiptOrderId(null)}
      />
    </div>
  );
};
