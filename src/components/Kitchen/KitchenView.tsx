import React, { useState, useEffect } from 'react';
import {
  ChefHat,
  Clock,
  CheckCircle2,
  Search,
  Store,
  UtensilsCrossed,
  Layers,
  Volume2,
  VolumeX,
  Plus,
  Printer,
  Eye,
  CheckCheck,
  Flame,
  Check,
  RefreshCw,
} from 'lucide-react';
import { useOrder } from '../../context/OrderContext';
import { useRestaurant } from '../../context/RestaurantContext';
import type { FoodOrderWithDetails } from '../../types/order';
import { FoodOrderDetailModal } from './FoodOrderDetailModal';
import { KitchenTicketPrintModal } from './KitchenTicketPrintModal';
import { CreateFoodOrderModal } from './CreateFoodOrderModal';

export const KitchenView: React.FC = () => {
  const {
    foodOrders,
    foodOrderDetails,
    updateFoodOrderDetailStatus,
    updateFoodOrderStatus,
    getFoodOrderWithDetails,
    refreshFoodOrdersByRestaurant,
  } = useOrder();

  const { restaurants, selectedRestaurantId, setSelectedRestaurantId, floors, refreshRestaurants, refreshFloors } = useRestaurant();

  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  useEffect(() => {
    if (restaurants.length === 0) {
      refreshRestaurants();
    }
    if (floors.length === 0) {
      refreshFloors();
    }
  }, [refreshRestaurants, refreshFloors, restaurants.length, floors.length]);

  useEffect(() => {
    if (selectedRestaurantId) {
      refreshFoodOrdersByRestaurant(selectedRestaurantId);
    }
  }, [selectedRestaurantId, refreshFoodOrdersByRestaurant]);

  const handleRefresh = async () => {
    if (!selectedRestaurantId) return;
    setIsRefreshing(true);
    await refreshFoodOrdersByRestaurant(selectedRestaurantId);
    setIsRefreshing(false);
  };

  // View States
  const [activeTab, setActiveTab] = useState<'TICKETS' | 'BATCH' | 'HISTORY'>('TICKETS');
  const [filterFloorId, setFilterFloorId] = useState<number | 'ALL'>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // Modals
  const [selectedFoodOrder, setSelectedFoodOrder] = useState<FoodOrderWithDetails | null>(null);
  const [printFoodOrder, setPrintFoodOrder] = useState<FoodOrderWithDetails | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);

  // Filter food orders by selected restaurant
  const filteredFoodOrders = foodOrders
    .map((fo) => getFoodOrderWithDetails(fo.id)!)
    .filter(Boolean)
    .filter((fo) => !selectedRestaurantId || fo.restaurantId === selectedRestaurantId);

  // Active tickets (WAITING)
  const waitingTickets = filteredFoodOrders.filter((fo) => fo.status === 'WAITING');

  // Completed tickets
  const completedTickets = filteredFoodOrders.filter((fo) => fo.status === 'COMPLETED');

  // Filter tickets by floor & search
  const displayTickets = (activeTab === 'HISTORY' ? completedTickets : waitingTickets).filter(
    (ticket) => {
      if (filterFloorId !== 'ALL' && ticket.floorId !== filterFloorId) return false;

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchTable = ticket.tableName?.toLowerCase().includes(q);
        const matchCustomer = ticket.customerName?.toLowerCase().includes(q);
        const matchOrderId = ticket.orderId.toString().includes(q);
        const matchTicketId = ticket.id.toString().includes(q);
        const matchDish = ticket.details.some((d) => d.foodName.toLowerCase().includes(q));

        return matchTable || matchCustomer || matchOrderId || matchTicketId || matchDish;
      }

      return true;
    }
  );

  // Calculate metrics
  const totalWaitingTickets = waitingTickets.length;

  const allWaitingItems = foodOrderDetails.filter((d) => {
    const parentOrder = foodOrders.find((f) => f.id === d.foodOrderId);
    return (
      parentOrder?.status === 'WAITING' &&
      (!selectedRestaurantId || parentOrder.restaurantId === selectedRestaurantId) &&
      d.status === 'WAITING'
    );
  });

  const allCookedItems = foodOrderDetails.filter((d) => {
    const parentOrder = foodOrders.find((f) => f.id === d.foodOrderId);
    return (
      (!selectedRestaurantId || parentOrder?.restaurantId === selectedRestaurantId) &&
      d.status === 'COOKED'
    );
  });

  // Calculate elapsed time formatted string and severity warning
  const getElapsedTimeInfo = (createdAtStr: string) => {
    const diffMs = new Date().getTime() - new Date(createdAtStr).getTime();
    const mins = Math.floor(diffMs / (1000 * 60));

    let severity: 'normal' | 'medium' | 'urgent' = 'normal';
    if (mins >= 20) severity = 'urgent';
    else if (mins >= 10) severity = 'medium';

    let label = 'Vừa tới';
    if (mins >= 60) label = `${Math.floor(mins / 60)}h ${mins % 60}m`;
    else if (mins >= 1) label = `${mins} phút`;

    return { mins, label, severity };
  };

  // Batch Mode Grouping: Group all WAITING foodOrderDetail items by foodName
  const batchGroupedFoods = React.useMemo(() => {
    const groups: Record<
      string,
      {
        foodId: number;
        foodName: string;
        totalQuantity: number;
        tickets: Array<{
          foodOrderId: number;
          tableName: string;
          floorName: string;
          quantity: number;
          createdAt: string;
        }>;
      }
    > = {};

    waitingTickets.forEach((ticket) => {
      ticket.details.forEach((item) => {
        if (item.status === 'WAITING') {
          if (!groups[item.foodName]) {
            groups[item.foodName] = {
              foodId: item.foodId,
              foodName: item.foodName,
              totalQuantity: 0,
              tickets: [],
            };
          }

          groups[item.foodName].totalQuantity += item.quantity;
          groups[item.foodName].tickets.push({
            foodOrderId: ticket.id,
            tableName: ticket.tableName || `Bàn ${ticket.tableId}`,
            floorName: ticket.floorName || `Tầng ${ticket.floorId}`,
            quantity: item.quantity,
            createdAt: ticket.createdAt,
          });
        }
      });
    });

    return Object.values(groups);
  }, [waitingTickets]);

  // Handle Cook All Batch
  const handleBatchCookFood = (foodName: string) => {
    waitingTickets.forEach((ticket) => {
      ticket.details.forEach((item) => {
        if (item.foodName === foodName && item.status === 'WAITING') {
          updateFoodOrderDetailStatus(ticket.id, item.foodId, 'COOKED');
        }
      });
    });
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-5 relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="space-y-1.5 z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-semibold border border-blue-500/30">
            <ChefHat className="w-4 h-4 text-blue-400" />
            <span>KDS • FoodOrderEntity & FoodOrderDetailEntity</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight flex items-center gap-3">
            <span>Quản Lý Đơn Bếp Nấu</span>
            <span className="text-xs font-bold px-2.5 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-lg">
              {totalWaitingTickets} phiếu chờ
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
            Hệ thống điều phối thực đơn bếp theo thời gian thực (FoodOrderStatus: WAITING → COMPLETED | DetailStatus: WAITING → COOKED / SOLD_OUT / CANCELLED).
          </p>
        </div>

        {/* Top Controls */}
        <div className="flex flex-wrap items-center gap-3 z-10 shrink-0">
          {/* Restaurant Selector */}
          <div className="flex items-center gap-2 bg-slate-800/90 border border-slate-700/80 rounded-xl px-3 py-2 text-xs">
            <Store className="w-4 h-4 text-blue-400" />
            <select
              value={selectedRestaurantId}
              onChange={(e) => setSelectedRestaurantId(Number(e.target.value))}
              className="bg-transparent text-white font-bold focus:outline-none cursor-pointer"
            >
              {restaurants.map((r) => (
                <option key={r.id} value={r.id} className="bg-slate-800 text-white">
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          {/* Refresh / Sync Button */}
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="p-2.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            title="Tải lại danh sách đơn bếp từ máy chủ"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Đồng bộ</span>
          </button>

          {/* Sound Alarm Toggle */}
          <button
            type="button"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              soundEnabled
                ? 'bg-slate-800 text-emerald-400 border-slate-700 hover:bg-slate-700'
                : 'bg-slate-800/50 text-slate-400 border-slate-800'
            }`}
            title="Bật/Tắt chuông báo động đơn mới"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span className="hidden sm:inline">{soundEnabled ? 'Chuông Bật' : 'Chuông Tắt'}</span>
          </button>

          {/* Add Food Order Button */}
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Gửi Đơn Bếp Mới</span>
          </button>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Waiting Tickets Card */}
        <div className="bg-gradient-to-br from-amber-500/10 to-amber-500/5 border border-amber-300/80 p-4 rounded-2xl shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-amber-800 uppercase tracking-wider">Phiếu bếp chờ (WAITING)</p>
            <p className="text-3xl font-black text-amber-900 mt-1">{totalWaitingTickets} <span className="text-xs font-bold">phiếu</span></p>
            <p className="text-[11px] text-amber-700 font-medium mt-1">Cần đầu phối ngay</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center font-bold shadow-md">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        {/* Waiting Food Items Card */}
        <div className="bg-gradient-to-br from-rose-500/10 to-rose-500/5 border border-rose-300/80 p-4 rounded-2xl shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-rose-800 uppercase tracking-wider">Món đang chờ chế biến</p>
            <p className="text-3xl font-black text-rose-900 mt-1">{allWaitingItems.length} <span className="text-xs font-bold">món</span></p>
            <p className="text-[11px] text-rose-700 font-medium mt-1">DetailStatus: WAITING</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-rose-600 text-white flex items-center justify-center font-bold shadow-md">
            <Flame className="w-6 h-6 animate-pulse" />
          </div>
        </div>

        {/* Cooked Food Items Card */}
        <div className="bg-gradient-to-br from-emerald-500/10 to-emerald-500/5 border border-emerald-300/80 p-4 rounded-2xl shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-emerald-800 uppercase tracking-wider">Món đã xong (COOKED)</p>
            <p className="text-3xl font-black text-emerald-900 mt-1">{allCookedItems.length} <span className="text-xs font-bold">món</span></p>
            <p className="text-[11px] text-emerald-700 font-medium mt-1">Đã sẵn sàng ra bàn</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-bold shadow-md">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        {/* Completed Food Orders Card */}
        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Đơn bếp đã hoàn tất</p>
            <p className="text-3xl font-black text-slate-900 mt-1">{completedTickets.length} <span className="text-xs font-bold">đơn</span></p>
            <p className="text-[11px] text-slate-500 font-medium mt-1">FoodOrderStatus: COMPLETED</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
            <UtensilsCrossed className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Control Bar: Mode Tabs, Floor Selector, Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Mode Tabs */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl w-full md:w-auto overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('TICKETS')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'TICKETS'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ChefHat className="w-4 h-4 text-amber-500" />
            <span>Phiếu Đơn Bếp ({totalWaitingTickets})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('BATCH')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'BATCH'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Flame className="w-4 h-4 text-rose-500" />
            <span>Gộp Món Chế Biến ({batchGroupedFoods.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('HISTORY')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'HISTORY'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CheckCheck className="w-4 h-4 text-emerald-600" />
            <span>Lịch Sử Đã Xong ({completedTickets.length})</span>
          </button>
        </div>

        {/* Filters and Search */}
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
          {/* Floor filter */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs w-full sm:w-auto">
            <Layers className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <select
              value={filterFloorId}
              onChange={(e) =>
                setFilterFloorId(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))
              }
              className="bg-transparent font-bold text-slate-700 focus:outline-none cursor-pointer w-full"
            >
              <option value="ALL">Tất cả tầng</option>
              {floors
                .filter((f) => !selectedRestaurantId || f.restaurantId === selectedRestaurantId)
                .map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
            </select>
          </div>

          {/* Search box */}
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm số bàn, tên món, mã phiếu..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {/* TAB CONTENT 1: TICKETS VIEW (Phiếu đơn bếp) */}
      {activeTab === 'TICKETS' && (
        <div className="space-y-4">
          {displayTickets.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
                <ChefHat className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-800">
                Hiện không có phiếu đơn bếp nào đang chờ!
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Tất cả món ăn đã được bếp chế biến hoàn tất. Khi có đơn đặt món mới từ nhân viên hoặc khách, phiếu bếp sẽ xuất hiện ngay lập tức tại đây.
              </p>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm đơn bếp thủ công</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {displayTickets.map((ticket) => {
                const timeInfo = getElapsedTimeInfo(ticket.createdAt);
                const waitingCount = ticket.details.filter((d) => d.status === 'WAITING').length;
                const totalItems = ticket.details.length;
                const progress = totalItems > 0 ? Math.round(((totalItems - waitingCount) / totalItems) * 100) : 0;

                return (
                  <div
                    key={ticket.id}
                    className={`bg-white rounded-2xl border transition-all duration-200 flex flex-col justify-between overflow-hidden shadow-2xs hover:shadow-md ${
                      timeInfo.severity === 'urgent'
                        ? 'border-rose-400 ring-2 ring-rose-100'
                        : timeInfo.severity === 'medium'
                        ? 'border-amber-300'
                        : 'border-slate-200/90'
                    }`}
                  >
                    {/* Ticket Header */}
                    <div className="p-4 bg-slate-50/80 border-b border-slate-100 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-black text-slate-900">
                            #FO-{ticket.id}
                          </span>
                          <span className="px-2.5 py-0.5 bg-blue-600 text-white rounded-lg font-black text-xs shadow-2xs">
                            {ticket.tableName}
                          </span>
                        </div>

                        {/* Waiting Timer Badge */}
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1 ${
                            timeInfo.severity === 'urgent'
                              ? 'bg-rose-100 text-rose-800 animate-pulse'
                              : timeInfo.severity === 'medium'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>{timeInfo.label}</span>
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
                        <span>{ticket.floorName} • #ORD-{ticket.orderId}</span>
                        <span className="font-semibold text-slate-700">{ticket.customerName}</span>
                      </div>

                      {/* Ticket Progress Bar */}
                      <div className="pt-1">
                        <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 mb-1">
                          <span>Chế biến: {totalItems - waitingCount}/{totalItems} món</span>
                          <span>{progress}%</span>
                        </div>
                        <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-emerald-500 h-1.5 rounded-full transition-all duration-300"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Food Items List */}
                    <div className="p-4 flex-1 space-y-2.5 divide-y divide-slate-100">
                      {ticket.details.map((item, idx) => (
                        <div
                          key={`${item.foodOrderId}-${item.foodId}-${idx}`}
                          className="pt-2 first:pt-0 flex items-start justify-between gap-2"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span className="w-6 h-6 rounded-lg bg-slate-900 text-white flex items-center justify-center font-black text-xs shrink-0 mt-0.5">
                              x{item.quantity}
                            </span>
                            <div className="min-w-0">
                              <p className="font-bold text-xs text-slate-900 leading-tight truncate">
                                {item.foodName}
                              </p>
                              <p className="text-[10px] text-slate-400 mt-0.5">
                                {item.price.toLocaleString('vi-VN')} đ
                              </p>
                            </div>
                          </div>

                          {/* Quick Action Status */}
                          <div className="shrink-0 flex items-center gap-1">
                            {item.status === 'WAITING' ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateFoodOrderDetailStatus(ticket.id, item.foodId, 'COOKED')
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shadow-2xs transition-colors cursor-pointer flex items-center gap-1"
                                >
                                  <Check className="w-3 h-3" />
                                  <span>Nấu xong</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateFoodOrderDetailStatus(ticket.id, item.foodId, 'SOLD_OUT')
                                  }
                                  className="px-2 py-1 rounded-lg bg-orange-100 hover:bg-orange-200 text-orange-800 font-bold text-[11px] cursor-pointer"
                                  title="Báo hết món"
                                >
                                  Hết
                                </button>
                              </div>
                            ) : (
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                  item.status === 'COOKED'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : item.status === 'SOLD_OUT'
                                    ? 'bg-orange-100 text-orange-800'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {item.status === 'COOKED' && '✓ Đã xong'}
                                {item.status === 'SOLD_OUT' && '⚠️ Hết món'}
                                {item.status === 'CANCELLED' && '✕ Đã hủy'}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Ticket Footer Actions */}
                    <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setPrintFoodOrder(ticket)}
                          className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-200 text-slate-600 text-xs transition-colors cursor-pointer"
                          title="In phiếu bếp"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedFoodOrder(ticket)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5 text-blue-600" />
                          <span>Chi tiết</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => updateFoodOrderStatus(ticket.id, 'COMPLETED')}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-2xs transition-colors cursor-pointer flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Hoàn tất phiếu</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT 2: BATCH CHEF VIEW (Gộp món ăn cho đầu bếp) */}
      {activeTab === 'BATCH' && (
        <div className="space-y-4">
          <div className="bg-amber-50/70 border border-amber-200 p-4 rounded-2xl flex items-center gap-3">
            <Flame className="w-6 h-6 text-amber-600 shrink-0" />
            <p className="text-xs text-amber-900 leading-relaxed font-medium">
              <strong className="font-bold">Chế độ gộp món dành cho Trưởng bếp:</strong> Hệ thống tự động tổng hợp số lượng từng món ăn đang chờ nấu ở tất cả các bàn. Đầu bếp có thể chế biến theo mẻ lớn và bấm <strong className="font-bold text-emerald-800">"Xác nhận nấu xong mẻ này"</strong> để hoàn tất món cho tất cả các bàn cùng lúc!
            </p>
          </div>

          {batchGroupedFoods.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <p className="text-sm font-bold text-slate-800">Tất cả các món ăn đã được nấu xong!</p>
              <p className="text-xs text-slate-400">Không có món nào đang chờ gom mẻ chế biến.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {batchGroupedFoods.map((group) => (
                <div
                  key={group.foodName}
                  className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                      <div>
                        <h3 className="font-black text-base text-slate-900 leading-snug">
                          {group.foodName}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Đang chờ tại {group.tickets.length} bàn ăn
                        </p>
                      </div>

                      <div className="px-3.5 py-1.5 bg-rose-600 text-white rounded-xl text-base font-black shrink-0 shadow-sm">
                        Tổng x{group.totalQuantity}
                      </div>
                    </div>

                    {/* Breakdown by Tables */}
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-bold text-slate-400 uppercase">
                        Phân bổ theo bàn:
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {group.tickets.map((t, i) => (
                          <div
                            key={i}
                            className="p-2 bg-slate-50 border border-slate-100 rounded-xl text-xs flex items-center justify-between"
                          >
                            <div>
                              <p className="font-bold text-slate-800">{t.tableName}</p>
                              <p className="text-[10px] text-slate-400">{t.floorName}</p>
                            </div>
                            <span className="px-2 py-0.5 bg-slate-900 text-white font-black rounded-lg text-xs">
                              x{t.quantity}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleBatchCookFood(group.foodName)}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-all shadow-sm cursor-pointer flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Xác nhận đã nấu xong mẻ {group.foodName} (x{group.totalQuantity})</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT 3: COMPLETED HISTORY */}
      {activeTab === 'HISTORY' && (
        <div className="space-y-4">
          {displayTickets.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-2">
              <CheckCheck className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">Chưa có lịch sử đơn bếp hoàn thành</p>
              <p className="text-xs text-slate-400">Các đơn bếp đã xử lý xong sẽ lưu tại đây.</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="p-4">Mã Phiếu Bếp</th>
                      <th className="p-4">Bàn & Tầng</th>
                      <th className="p-4">Mã Đơn Hàng</th>
                      <th className="p-4">Khách Hàng</th>
                      <th className="p-4">Số Món Ăn</th>
                      <th className="p-4">Giờ Tạo Phiếu</th>
                      <th className="p-4">Trạng Thái</th>
                      <th className="p-4 text-right">Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                    {displayTickets.map((ticket) => (
                      <tr key={ticket.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-4 font-black text-slate-900">#FO-{ticket.id}</td>
                        <td className="p-4 font-bold text-blue-700">
                          {ticket.tableName} <span className="text-slate-400 font-normal">({ticket.floorName})</span>
                        </td>
                        <td className="p-4 font-semibold text-slate-800">#ORD-{ticket.orderId}</td>
                        <td className="p-4">{ticket.customerName}</td>
                        <td className="p-4 font-bold">{ticket.details.length} món</td>
                        <td className="p-4 text-slate-500">
                          {new Date(ticket.createdAt).toLocaleTimeString('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="p-4">
                          <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-[11px] font-bold inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>COMPLETED</span>
                          </span>
                        </td>
                        <td className="p-4 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => setSelectedFoodOrder(ticket)}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 font-bold text-xs text-slate-700 cursor-pointer"
                          >
                            Xem lại
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      {selectedFoodOrder && (
        <FoodOrderDetailModal
          foodOrder={selectedFoodOrder}
          onClose={() => setSelectedFoodOrder(null)}
          onPrint={() => setPrintFoodOrder(selectedFoodOrder)}
        />
      )}

      {printFoodOrder && (
        <KitchenTicketPrintModal
          foodOrder={printFoodOrder}
          onClose={() => setPrintFoodOrder(null)}
        />
      )}

      {isCreateModalOpen && (
        <CreateFoodOrderModal
          onClose={() => setIsCreateModalOpen(false)}
        />
      )}
    </div>
  );
};
