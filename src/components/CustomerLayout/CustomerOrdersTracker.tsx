import React, { useState, useEffect, useCallback } from 'react';
import {
  Clock,
  ChefHat,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Utensils,
  Plus,
  ShoppingBag,
  Receipt,
  Sparkles,
  RotateCw,
  Loader2,
} from 'lucide-react';
import type { Table, Floor, Restaurant } from '../../types/restaurant';
import type { OrderStatus, OrderDetailStatus } from '../../types/order';
import { fetchOrdersByTable, type OrderDto, type OrderDetailDto } from '../../services/orderApi';
import type { TableDto } from '../../services/tableApi';
import { useRestaurant } from '../../context/RestaurantContext';

interface CustomerOrdersTrackerProps {
  selectedTable: { table: Table; floor: Floor; restaurant: Restaurant } | null;
  qrCodeParam?: string | null;
  onOpenMenu: () => void;
}

export const CustomerOrdersTracker: React.FC<CustomerOrdersTrackerProps> = ({
  selectedTable,
  qrCodeParam,
  onOpenMenu,
}) => {
  const { findTableByQrCode } = useRestaurant();
  const [apiOrders, setApiOrders] = useState<OrderDto[]>([]);
  const [fetchedTableInfo, setFetchedTableInfo] = useState<TableDto | null>(null);
  const [isLoadingApi, setIsLoadingApi] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const tableId = selectedTable?.table.id;
  const floorId = selectedTable?.floor.id;
  const restaurantId = selectedTable?.restaurant.id;

  const lastFetchedOrdersKeyRef = React.useRef<string | null>(null);

  // Workflow:
  // Use tableId, floorId, restaurantId directly from selectedTable
  // to GET /api/order/table?tableId=...&floorId=...&restaurantId=...
  const loadOrdersFromApi = useCallback(async (force = false) => {
    if (!tableId && !qrCodeParam) return;

    const queryKey = `${tableId || ''}_${floorId || ''}_${restaurantId || ''}_${qrCodeParam || ''}`;
    if (!force && lastFetchedOrdersKeyRef.current === queryKey) {
      return;
    }

    lastFetchedOrdersKeyRef.current = queryKey;
    setIsLoadingApi(true);
    setApiError(null);

    try {
      let targetTableId = tableId;
      let targetFloorId = floorId;
      let targetRestaurantId = restaurantId;

      if (!targetTableId && qrCodeParam) {
        // Fallback only if selectedTable is not available yet
        const tableData = await findTableByQrCode(qrCodeParam);
        if (!tableData) {
          throw new Error(`Không tìm thấy thông tin bàn cho mã QR '${qrCodeParam}'`);
        }
        setFetchedTableInfo(tableData);
        targetTableId = tableData.id;
        targetFloorId = tableData.floorId;
        targetRestaurantId = tableData.restaurantId;
      }

      if (!targetTableId) {
        return;
      }

      const ordersData = await fetchOrdersByTable(targetTableId, targetFloorId, targetRestaurantId);
      setApiOrders(ordersData || []);
    } catch (err) {
      console.error('Error fetching order data:', err);
      setApiError(
        err instanceof Error
          ? err.message
          : 'Không thể lấy thông tin đơn món từ máy chủ'
      );
    } finally {
      setIsLoadingApi(false);
    }
  }, [tableId, floorId, restaurantId, qrCodeParam, findTableByQrCode]);

  // Request API when component renders or target table/qr changes
  useEffect(() => {
    loadOrdersFromApi();
  }, [loadOrdersFromApi]);

  if (!selectedTable) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-12 text-center space-y-4 max-w-xl mx-auto my-8">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-slate-900">Chưa xác định bàn ăn</h3>
          <p className="text-xs text-slate-500">
            Không tìm thấy thông tin bàn ăn để theo dõi tiến độ bếp.
          </p>
        </div>
      </div>
    );
  }

  const formatVND = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price);
  };

  const formatTime = (isoString?: string) => {
    if (!isoString) return '';
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  const getOrderStatusBadge = (status: OrderStatus | string) => {
    switch (status) {
      case 'WAIT_CONFIRM':
        return {
          label: 'Chờ xác nhận',
          style: 'bg-amber-100 text-amber-800 border-amber-200',
          icon: Clock,
        };
      case 'WAITING':
        return {
          label: 'Đang nấu',
          style: 'bg-amber-100 text-amber-800 border-amber-200',
          icon: ChefHat,
        };
      case 'PENDING':
        return {
          label: 'Đang chuẩn bị & Phục vụ',
          style: 'bg-blue-100 text-blue-800 border-blue-200',
          icon: ChefHat,
        };
      case 'COMPLETED':
        return {
          label: 'Đã hoàn thành',
          style: 'bg-emerald-100 text-emerald-800 border-emerald-200',
          icon: CheckCircle2,
        };
      case 'CANCELED':
        return {
          label: 'Đã hủy',
          style: 'bg-rose-100 text-rose-800 border-rose-200',
          icon: XCircle,
        };
      default:
        return {
          label: status,
          style: 'bg-slate-100 text-slate-800 border-slate-200',
          icon: Clock,
        };
    }
  };

  const getItemDetailBadge = (status: OrderDetailStatus | string) => {
    switch (status) {
      case 'WAIT_CONFIRM':
        return {
          label: 'Chờ xác nhận',
          style: 'bg-yellow-50 text-yellow-700 border-yellow-200',
          icon: Clock,
        };
      case 'COOKING':
        return {
          label: 'Bếp đang làm',
          style: 'bg-amber-50 text-amber-700 border-amber-200',
          icon: ChefHat,
        };
      case 'COOKED':
        return {
          label: 'Đã nấu xong (Sắp ra món)',
          style: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          icon: CheckCircle2,
        };
      case 'SOLD_OUT':
        return {
          label: 'Hết món',
          style: 'bg-rose-50 text-rose-700 border-rose-200',
          icon: AlertTriangle,
        };
      case 'CANCELED':
        return {
          label: 'Đã hủy món',
          style: 'bg-slate-100 text-slate-500 border-slate-200',
          icon: XCircle,
        };
      default:
        return {
          label: status,
          style: 'bg-slate-50 text-slate-600 border-slate-200',
          icon: Clock,
        };
    }
  };

  // Grand total calculation for API orders (only including food item details with status COOKED)
  const apiGrandTotal = apiOrders.reduce((sum, order) => {
    const orderItems = order.orderDetailDtos || [];
    const cookedSum = orderItems.reduce((itemSum, item) => {
      const isCooked =
        item.status?.toUpperCase() === 'COOKED' ||
        (!item.status && order.status?.toUpperCase() === 'COOKED');
      return isCooked ? itemSum + item.currentPrice * item.quantity : itemSum;
    }, 0);
    return sum + cookedSum;
  }, 0);

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-24">
      {/* Table Banner Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 p-6 rounded-2xl text-white shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold border border-blue-400/30">
            <Sparkles className="w-3.5 h-3.5" />
            Theo dõi tiến độ món ăn tại bàn
          </span>
          <h2 className="text-2xl font-black tracking-tight">
            Bàn {selectedTable.table.tableNumber} - {selectedTable.floor.name}
          </h2>
          <p className="text-xs text-slate-300">
            {selectedTable.restaurant.name} • {selectedTable.restaurant.address}
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => loadOrdersFromApi(true)}
            disabled={isLoadingApi}
            className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-95 disabled:opacity-60"
            title="Làm mới danh sách từ máy chủ"
          >
            <RotateCw className={`w-4 h-4 ${isLoadingApi ? 'animate-spin' : ''}`} />
            <span className="hidden md:inline">Tải lại</span>
          </button>

          <button
            type="button"
            onClick={onOpenMenu}
            className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Gọi Thêm Món</span>
          </button>
        </div>
      </div>

      {/* Loading state indicator */}
      {isLoadingApi && (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-6 text-center text-blue-800 space-y-2 flex flex-col items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
          <p className="text-xs font-bold">
            Đang truy vấn danh sách đơn món từ `/api/order/table`...
          </p>
        </div>
      )}

      {/* Info badge showing table details used for querying orders */}
      {(selectedTable || fetchedTableInfo) && !isLoadingApi && (
        <div className="bg-slate-100 border border-slate-200/80 rounded-xl p-3 text-xs text-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Sử dụng thông tin bàn ({selectedTable ? `Bàn ${selectedTable.table.tableNumber} - ${selectedTable.floor.name}` : `Mã QR: ${fetchedTableInfo?.qrCode}`}):
            </span>
          </div>
          <div className="flex items-center gap-2 font-mono text-[11px] font-bold text-blue-700 bg-blue-50/80 px-2.5 py-1 rounded-lg border border-blue-200 shrink-0">
            <span>tableId: {selectedTable ? selectedTable.table.id : fetchedTableInfo?.id}</span>
            <span>•</span>
            <span>floorId: {selectedTable ? selectedTable.floor.id : fetchedTableInfo?.floorId}</span>
            <span>•</span>
            <span>restaurantId: {selectedTable ? selectedTable.restaurant.id : fetchedTableInfo?.restaurantId}</span>
          </div>
        </div>
      )}

      {/* Error state alert */}
      {apiError && !isLoadingApi && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-xs text-rose-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{apiError}</span>
          </div>
          <button
            type="button"
            onClick={loadOrdersFromApi}
            className="underline font-bold text-rose-900 cursor-pointer ml-2 shrink-0"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* API Orders List */}
      {!isLoadingApi && apiOrders.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-12 text-center space-y-3">
          <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">
            Bàn này chưa gửi yêu cầu gọi món nào
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Hãy chọn các món ăn hấp dẫn từ Thực đơn điện tử để bếp chuẩn bị cho bạn ngay nhé!
          </p>
          <button
            type="button"
            onClick={onOpenMenu}
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer inline-flex items-center gap-2"
          >
            <Utensils className="w-4 h-4" />
            <span>Mở Thực Đơn Điện Tử</span>
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Display API-fetched orders */}
          {apiOrders.map((order, orderIdx) => {
                const statusConfig = getOrderStatusBadge(order.status);
                const StatusIcon = statusConfig.icon;
                const orderItems = order.orderDetailDtos || [];
                const cookedOrderTotal = orderItems.reduce((sum, item) => {
                  const isCooked =
                    item.status?.toUpperCase() === 'COOKED' ||
                    (!item.status && order.status?.toUpperCase() === 'COOKED');
                  return isCooked ? sum + item.currentPrice * item.quantity : sum;
                }, 0);

                return (
                  <div
                    key={`api-order-${orderIdx}`}
                    className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden"
                  >
                    {/* Ticket Top Bar */}
                    <div className="p-4 sm:p-5 bg-slate-50 border-b border-slate-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm">
                          #{orderIdx + 1}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-slate-900 text-base">
                              Đơn Đặt Món #{orderIdx + 1}
                            </h4>
                            {order.createdAt && (
                              <span className="text-xs text-slate-500">
                                ({formatTime(order.createdAt)})
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500">
                            Khách hàng:{' '}
                            <strong className="text-slate-800">
                              {order.customerName || 'Khách tại bàn'}
                            </strong>{' '}
                            ({order.customerPhone || 'Chưa cung cấp SĐT'})
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold border flex items-center gap-1.5 ${statusConfig.style}`}
                        >
                          <StatusIcon className="w-3.5 h-3.5" />
                          <span>{statusConfig.label}</span>
                        </span>
                      </div>
                    </div>

                    {/* Ordered Items List */}
                    <div className="p-5 space-y-3">
                      <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                        Chi tiết món ăn đang chế biến ({orderItems.length} món):
                      </h5>

                      <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
                        {orderItems.map((item: OrderDetailDto, itemIdx: number) => {
                          const detailBadge = getItemDetailBadge(item.status);
                          const DetailIcon = detailBadge.icon;

                          return (
                            <div
                              key={`api-item-${itemIdx}`}
                              className="p-3.5 bg-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 hover:bg-slate-50/60 transition-colors"
                            >
                              <div className="flex items-center gap-3">
                                <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-800 font-black text-xs flex items-center justify-center">
                                  {item.quantity}x
                                </span>
                                <div>
                                  <p className="text-xs font-bold text-slate-900">
                                    {item.foodName}
                                  </p>
                                  <p className="text-[11px] text-slate-500">
                                    Đơn giá: {formatVND(item.currentPrice)}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-3 self-end sm:self-center">
                                <span
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1 ${detailBadge.style}`}
                                >
                                  <DetailIcon className="w-3 h-3" />
                                  <span>{detailBadge.label}</span>
                                </span>
                                <span className="text-xs font-extrabold text-slate-900">
                                  {formatVND(item.currentPrice * item.quantity)}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Footer Subtotal - Chỉ hiển thị cho những đơn có chi tiết đơn hàng trạng thái COOKED */}
                    {cookedOrderTotal > 0 && (
                      <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-800">
                        <span className="flex items-center gap-1.5 text-slate-600">
                          <Receipt className="w-4 h-4 text-blue-600" />
                          <span>Tổng tiền đơn này:</span>
                        </span>
                        <span className="text-base font-extrabold text-blue-600">
                          {formatVND(cookedOrderTotal)}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}

          {/* Grand Total Bar */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Tổng cộng các đơn gọi tại bàn này
              </p>
              <p className="text-2xl font-black text-slate-900 tracking-tight mt-0.5">
                {formatVND(apiGrandTotal)}
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenMenu}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Gọi Thêm Món Ngay</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

