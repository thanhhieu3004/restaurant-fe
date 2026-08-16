import React from 'react';
import {
  X,
  ChefHat,
  Clock,
  CheckCircle2,
  Ban,
  Printer,
  Store,
  Layers,
  ShoppingBag,
} from 'lucide-react';
import type { FoodOrderWithDetails, DetailStatus } from '../../types/order';
import { useOrder } from '../../context/OrderContext';

interface FoodOrderDetailModalProps {
  foodOrder: FoodOrderWithDetails;
  onClose: () => void;
  onPrint?: () => void;
}

export const FoodOrderDetailModal: React.FC<FoodOrderDetailModalProps> = ({
  foodOrder,
  onClose,
  onPrint,
}) => {
  const { updateFoodOrderDetailStatus, updateFoodOrderStatus, batchUpdateFoodOrderDetails } =
    useOrder();

  const [actionError, setActionError] = useState<string | null>(null);

  const handleUpdateItemStatus = async (foodId: number, status: DetailStatus) => {
    setActionError(null);
    const result = await updateFoodOrderDetailStatus(foodOrder.id, foodId, status);
    if (!result.success && result.message) {
      setActionError(result.message);
    }
  };

  const handleCompleteAll = () => {
    batchUpdateFoodOrderDetails(foodOrder.id, 'COOKED');
  };

  const handleMarkOrderCompleted = () => {
    updateFoodOrderStatus(foodOrder.id, 'COMPLETED');
  };

  const calculateElapsedTime = (createdAt: string) => {
    const diffMs = new Date().getTime() - new Date(createdAt).getTime();
    const mins = Math.floor(diffMs / (1000 * 60));
    if (mins < 1) return 'Vừa tạo';
    if (mins < 60) return `${mins} phút trước`;
    const hours = Math.floor(mins / 60);
    return `${hours} giờ ${mins % 60}p trước`;
  };

  const waitingCount = foodOrder.details.filter((d) => d.status === 'WAITING').length;
  const cookedCount = foodOrder.details.filter((d) => d.status === 'COOKED').length;
  const totalItems = foodOrder.details.length;
  const progressPercent = totalItems > 0 ? Math.round(((totalItems - waitingCount) / totalItems) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold shadow-md">
              <ChefHat className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black tracking-tight">
                  Phiếu Đơn Bếp #FO-{foodOrder.id}
                </h3>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    foodOrder.status === 'WAITING'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  }`}
                >
                  {foodOrder.status === 'WAITING' ? 'Đang chờ chế biến' : 'Đã hoàn thành đơn bếp'}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Mã đơn hàng gốc: #ORD-{foodOrder.orderId} • Khách hàng: {foodOrder.customerName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Info Grid Bar */}
        <div className="bg-slate-50 border-b border-slate-200 p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs shrink-0">
          <div className="space-y-0.5">
            <span className="text-slate-400 flex items-center gap-1 font-medium">
              <Store className="w-3.5 h-3.5 text-slate-500" />
              Cơ sở
            </span>
            <p className="font-bold text-slate-800">{foodOrder.restaurantName}</p>
          </div>

          <div className="space-y-0.5">
            <span className="text-slate-400 flex items-center gap-1 font-medium">
              <Layers className="w-3.5 h-3.5 text-slate-500" />
              Tầng & Bàn
            </span>
            <p className="font-bold text-blue-700">{foodOrder.tableName} ({foodOrder.floorName})</p>
          </div>

          <div className="space-y-0.5">
            <span className="text-slate-400 flex items-center gap-1 font-medium">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              Thời gian gửi
            </span>
            <p className="font-bold text-slate-800">{calculateElapsedTime(foodOrder.createdAt)}</p>
          </div>

          <div className="space-y-0.5">
            <span className="text-slate-400 flex items-center gap-1 font-medium">
              <ShoppingBag className="w-3.5 h-3.5 text-slate-500" />
              Tiến độ bếp
            </span>
            <p className="font-bold text-emerald-700">{progressPercent}% ({cookedCount}/{totalItems} món)</p>
          </div>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-slate-100 h-1.5 shrink-0">
          <div
            className="bg-emerald-500 h-1.5 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Detail Items Table */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {actionError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 font-medium text-xs">
              {actionError}
            </div>
          )}

          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Danh sách món ăn cần chế biến (FoodOrderDetailEntity)
            </h4>

            {foodOrder.status === 'WAITING' && waitingCount > 0 && (
              <button
                type="button"
                onClick={handleCompleteAll}
                className="text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Nấu xong tất cả món</span>
              </button>
            )}
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
            {foodOrder.details.map((item, idx) => (
              <div
                key={`${item.foodOrderId}-${item.foodId}-${idx}`}
                className={`p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  item.status === 'WAITING' ? 'bg-amber-50/50' : 'bg-white'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-lg bg-slate-900 text-white flex items-center justify-center font-black text-xs shrink-0">
                    x{item.quantity}
                  </span>
                  <div>
                    <h5 className="font-bold text-sm text-slate-900">{item.foodName}</h5>
                    <p className="text-xs text-slate-500">
                      Đơn giá: {item.price.toLocaleString('vi-VN')} đ • Mã món: #{item.foodId}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 justify-between sm:justify-end">
                  {/* Item Status Badge */}
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                      item.status === 'WAITING'
                        ? 'bg-amber-100 text-amber-800'
                        : item.status === 'COOKED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : item.status === 'SOLD_OUT'
                        ? 'bg-orange-100 text-orange-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {item.status === 'WAITING' && '⏳ Chờ nấu'}
                    {item.status === 'COOKED' && '✓ Đã nấu xong'}
                    {item.status === 'SOLD_OUT' && '⚠️ Hết món'}
                    {item.status === 'CANCELLED' && '✕ Đã hủy món'}
                  </span>

                  {/* Actions for WAITING items */}
                  {item.status === 'WAITING' && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleUpdateItemStatus(item.foodId, 'COOKED')}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors cursor-pointer"
                        title="Đánh dấu đã nấu xong"
                      >
                        Chế biến xong
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateItemStatus(item.foodId, 'SOLD_OUT')}
                        className="px-2 py-1 rounded-lg bg-orange-100 hover:bg-orange-200 text-orange-800 font-bold text-xs transition-colors cursor-pointer"
                        title="Báo hết nguyên liệu món này"
                      >
                        Báo hết
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateItemStatus(item.foodId, 'CANCELLED')}
                        className="p-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-xs transition-colors cursor-pointer"
                        title="Hủy món"
                      >
                        <Ban className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Database Entity Logs Box */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1.5 text-[11px] text-slate-600">
            <p className="font-bold text-slate-800 flex items-center gap-1.5">
              <ChefHat className="w-3.5 h-3.5 text-blue-600" />
              <span>Thông tin bản ghi cơ sở dữ liệu backend:</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 font-mono text-[10px] text-slate-500">
              <p>FoodOrder.id: <span className="text-slate-900 font-semibold">{foodOrder.id}</span></p>
              <p>FoodOrder.status: <span className="text-slate-900 font-semibold">{foodOrder.status}</span></p>
              <p>tableId: {foodOrder.tableId} | floorId: {foodOrder.floorId}</p>
              <p>restaurantId: {foodOrder.restaurantId} | orderId: {foodOrder.orderId}</p>
              <p>orderCreatedAt: {new Date(foodOrder.orderCreatedAt).toLocaleString('vi-VN')}</p>
              <p>createdAt: {new Date(foodOrder.createdAt).toLocaleString('vi-VN')}</p>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 p-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          {onPrint ? (
            <button
              type="button"
              onClick={onPrint}
              className="w-full sm:w-auto px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 font-bold text-xs text-slate-700 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4 text-slate-500" />
              <span>In phiếu bếp (In nhiệt)</span>
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            {foodOrder.status === 'WAITING' && (
              <button
                type="button"
                onClick={handleMarkOrderCompleted}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors shadow-sm cursor-pointer flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Hoàn tất phiếu đơn bếp này</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs transition-colors cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
