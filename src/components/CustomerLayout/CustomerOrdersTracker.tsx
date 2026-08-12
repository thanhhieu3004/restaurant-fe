import React from 'react';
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
} from 'lucide-react';
import { useOrder } from '../../context/OrderContext';
import type { Table, Floor, Restaurant } from '../../types/restaurant';
import type { OrderStatus, OrderDetailStatus } from '../../types/order';

interface CustomerOrdersTrackerProps {
  selectedTable: { table: Table; floor: Floor; restaurant: Restaurant } | null;
  onOpenMenu: () => void;
  onOpenTableSelector: () => void;
}

export const CustomerOrdersTracker: React.FC<CustomerOrdersTrackerProps> = ({
  selectedTable,
  onOpenMenu,
  onOpenTableSelector,
}) => {
  const { getOrdersByTable, foodOrders } = useOrder();

  if (!selectedTable) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-12 text-center space-y-4 max-w-xl mx-auto my-8">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-slate-900">Chưa chọn bàn ăn</h3>
          <p className="text-xs text-slate-500">
            Vui lòng chọn hoặc quét mã QR bàn ăn của bạn để theo dõi tiến độ bếp nấu món ăn.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenTableSelector}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer"
        >
          Chọn Bàn Ngay
        </button>
      </div>
    );
  }

  const tableOrders = getOrdersByTable(selectedTable.table.id);

  const formatVND = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price);
  };

  const formatTime = (isoString?: string) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  };

  const getOrderStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'WAITING':
        return {
          label: 'Đang chờ tiếp nhận',
          style: 'bg-amber-100 text-amber-800 border-amber-200',
          icon: Clock,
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

  const getItemDetailBadge = (status: OrderDetailStatus) => {
    switch (status) {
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

  const grandTotal = tableOrders.reduce((sum, o) => sum + o.totalPrice, 0);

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

        <div className="flex items-center gap-3 w-full sm:w-auto">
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

      {/* Table Orders List */}
      {tableOrders.length === 0 ? (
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
          {tableOrders.map((order) => {
            const statusConfig = getOrderStatusBadge(order.status);
            const StatusIcon = statusConfig.icon;

            // Related Kitchen Tickets (FoodOrders) for this Order
            const relatedFoodOrders = foodOrders.filter((fo) => fo.orderId === order.id);

            return (
              <div
                key={order.id}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden"
              >
                {/* Ticket Top Bar */}
                <div className="p-4 sm:p-5 bg-slate-50 border-b border-slate-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm">
                      #{order.id}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-slate-900 text-base">
                          Đơn Đặt Món #{order.id}
                        </h4>
                        <span className="text-xs text-slate-500">
                          ({formatTime(order.createdAt)})
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        Khách hàng: <strong className="text-slate-800">{order.customerName}</strong> ({order.customerPhone || 'Chưa cung cấp SĐT'})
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
                    Chi tiết món ăn đang chế biến ({order.details.length} món):
                  </h5>

                  <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
                    {order.details.map((item) => {
                      const detailBadge = getItemDetailBadge(item.status);
                      const DetailIcon = detailBadge.icon;

                      return (
                        <div
                          key={item.foodId}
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

                  {/* Kitchen Ticket Sync Indicator */}
                  {relatedFoodOrders.length > 0 && (
                    <div className="bg-blue-50/80 rounded-xl p-3 border border-blue-100 text-xs text-blue-900 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <ChefHat className="w-4 h-4 text-blue-600" />
                        <span>
                          Đã đồng bộ sang KDS Bếp (Phiếu bếp: #{relatedFoodOrders.map((f) => f.id).join(', #')})
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-blue-700 bg-white px-2 py-0.5 rounded border border-blue-200">
                        Live KDS
                      </span>
                    </div>
                  )}
                </div>

                {/* Footer Subtotal */}
                <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-800">
                  <span className="flex items-center gap-1.5 text-slate-600">
                    <Receipt className="w-4 h-4 text-blue-600" />
                    <span>Tổng tiền đơn này:</span>
                  </span>
                  <span className="text-base font-extrabold text-blue-600">
                    {formatVND(order.totalPrice)}
                  </span>
                </div>
              </div>
            );
          })}

          {/* Grand Total Bar */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Tổng cộng các đơn gọi tại bàn này
              </p>
              <p className="text-2xl font-black text-slate-900 tracking-tight mt-0.5">
                {formatVND(grandTotal)}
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
