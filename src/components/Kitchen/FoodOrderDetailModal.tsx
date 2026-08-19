import React, { useState } from 'react';
import {
  X,
  ChefHat,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Printer,
  Store,
  Layers,
  ShoppingBag,
  Loader2,
  Check,
} from 'lucide-react';
import type { FoodOrderDto } from '../../services/kitchenApi';
import { useOrder } from '../../context/OrderContext';
import { useRestaurant } from '../../context/RestaurantContext';
import { useMenu } from '../../context/MenuContext';

interface FoodOrderDetailModalProps {
  foodOrder: FoodOrderDto;
  onClose: () => void;
  onPrint?: () => void;
}

export const FoodOrderDetailModal: React.FC<FoodOrderDetailModalProps> = ({
  foodOrder,
  onClose,
  onPrint,
}) => {
  const { cookFood, soldOutFood } = useOrder();
  const { restaurants, floors, tables } = useRestaurant();
  const { foods } = useMenu();

  const [loadingItemId, setLoadingItemId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Helper to resolve foodId
  const resolveFoodId = (item: FoodOrderDetailDto, index: number): number => {
    if (item.foodId && item.foodId > 0) return item.foodId;
    const found = foods.find((f) => f.name.trim().toLowerCase() === item.foodName.trim().toLowerCase());
    return found ? found.id : index + 1;
  };

  const handleCook = async (item: FoodOrderDetailDto, index: number) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    const itemKey = `${foodOrder.id}-${item.foodName}-${index}`;
    setLoadingItemId(itemKey);

    const foodOrderId = item.foodOrderId || foodOrder.id;
    const foodId = resolveFoodId(item, index);
    const res = await cookFood(foodOrderId, foodId, foodOrder.orderId);
    setLoadingItemId(null);

    if (!res.success) {
      setErrorMessage(res.message || 'Lỗi khi cập nhật trạng thái nấu xong');
    } else {
      setSuccessMessage(res.message || `Món "${item.foodName}" đã nấu xong.`);
    }
  };

  const handleSoldOut = async (item: FoodOrderDetailDto, index: number) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    const itemKey = `${foodOrder.id}-${item.foodName}-${index}`;
    setLoadingItemId(itemKey);

    const foodOrderId = item.foodOrderId || foodOrder.id;
    const foodId = resolveFoodId(item, index);
    const res = await soldOutFood(foodOrderId, foodId, foodOrder.orderId);
    setLoadingItemId(null);

    if (!res.success) {
      setErrorMessage(res.message || 'Lỗi khi cập nhật trạng thái hết món');
    } else {
      setSuccessMessage(res.message || `Món "${item.foodName}" đã báo hết.`);
    }
  };

  const calculateElapsedTime = (createdAtStr: string) => {
    if (!createdAtStr) return 'Vừa tạo';
    const diffMs = new Date().getTime() - new Date(createdAtStr).getTime();
    const mins = Math.floor(diffMs / (1000 * 60));
    if (mins < 1) return 'Vừa tạo';
    if (mins < 60) return `${mins} phút trước`;
    const hours = Math.floor(mins / 60);
    return `${hours} giờ ${mins % 60}p trước`;
  };

  const restaurantName =
    restaurants.find((r) => r.id === foodOrder.restaurantId)?.name || `Nhà hàng #${foodOrder.restaurantId}`;

  const tableObj = tables.find((t) => t.id === foodOrder.tableId);
  const tableName = tableObj
    ? tableObj.index !== undefined && tableObj.index !== null
      ? `Bàn ${tableObj.index}`
      : tableObj.tableNumber
      ? `Bàn ${tableObj.tableNumber}`
      : `Bàn ${foodOrder.tableId}`
    : `Bàn ${foodOrder.tableId}`;

  const floorObj = floors.find((f) => f.id === foodOrder.floorId || f.index === foodOrder.floorId);
  const floorName = floorObj
    ? floorObj.index !== undefined && floorObj.index !== null
      ? `Tầng ${floorObj.index}`
      : floorObj.name || `Tầng ${foodOrder.floorId}`
    : `Tầng ${foodOrder.floorId}`;

  const details = foodOrder.lDetailDtos || [];
  const waitingCount = details.filter((d) => d.status === 'WAITING').length;
  const cookedCount = details.filter((d) => d.status === 'COOKED').length;
  const totalItems = details.length;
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
                  Phiếu Bếp #FO-{foodOrder.id}
                </h3>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    foodOrder.status === 'WAITING'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  }`}
                >
                  {foodOrder.status === 'WAITING' ? 'Đang chuẩn bị (WAITING)' : 'Hoàn tất (COMPLETED)'}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Mã đơn hàng liên kết: #ORD-{foodOrder.orderId}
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
            <p className="font-bold text-slate-800 truncate">{restaurantName}</p>
          </div>

          <div className="space-y-0.5">
            <span className="text-slate-400 flex items-center gap-1 font-medium">
              <Layers className="w-3.5 h-3.5 text-slate-500" />
              Tầng & Bàn
            </span>
            <p className="font-bold text-blue-700">{tableName} ({floorName})</p>
          </div>

          <div className="space-y-0.5">
            <span className="text-slate-400 flex items-center gap-1 font-medium">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              Thời gian
            </span>
            <p className="font-bold text-slate-800">{calculateElapsedTime(foodOrder.createdAt)}</p>
          </div>

          <div className="space-y-0.5">
            <span className="text-slate-400 flex items-center gap-1 font-medium">
              <ShoppingBag className="w-3.5 h-3.5 text-slate-500" />
              Tiến độ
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

        {/* Alerts */}
        {errorMessage && (
          <div className="m-4 mb-0 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 font-semibold text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="m-4 mb-0 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 font-semibold text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Detail Items Table */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Danh sách món ăn (FoodOrderDetailEntity)
            </h4>
            <span className="text-xs font-semibold text-slate-400">
              Tổng số: {totalItems} món
            </span>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
            {details.map((item, idx) => {
              const itemKey = `${foodOrder.id}-${item.foodName}-${idx}`;
              const isLoading = loadingItemId === itemKey;

              return (
                <div
                  key={itemKey}
                  className={`p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    item.status === 'WAITING' ? 'bg-amber-50/40' : 'bg-white'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-lg bg-slate-900 text-white flex items-center justify-center font-black text-xs shrink-0">
                      x{item.quantity}
                    </span>
                    <div>
                      <h5 className="font-bold text-sm text-slate-900">{item.foodName}</h5>
                      <p className="text-xs text-slate-500">
                        Số lượng: {item.quantity} • Trạng thái: {item.status}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 justify-between sm:justify-end">
                    {/* Status Badge */}
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                        item.status === 'WAITING'
                          ? 'bg-amber-100 text-amber-800'
                          : item.status === 'COOKED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-orange-100 text-orange-800'
                      }`}
                    >
                      {item.status === 'WAITING' && '⏳ Chờ nấu'}
                      {item.status === 'COOKED' && '✓ Đã nấu xong'}
                      {item.status === 'SOLD_OUT' && '⚠️ Hết món'}
                    </span>

                    {/* API Actions for WAITING items */}
                    {item.status === 'WAITING' && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isLoading}
                          onClick={() => handleCook(item, idx)}
                          className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors cursor-pointer flex items-center gap-1 shadow-2xs disabled:opacity-50"
                          title="POST /kitchen/api/food-order/detail/cook"
                        >
                          {isLoading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Check className="w-3.5 h-3.5" />
                          )}
                          <span>Nấu xong</span>
                        </button>

                        <button
                          type="button"
                          disabled={isLoading}
                          onClick={() => handleSoldOut(item, idx)}
                          className="px-2.5 py-1 rounded-lg bg-orange-100 hover:bg-orange-200 text-orange-800 font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
                          title="POST /kitchen/api/food-order/detail/sold-out"
                        >
                          Hết món
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Backend API Info Box */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1 text-[11px] text-slate-500 font-mono">
            <p className="font-bold text-slate-700 font-sans">Thông tin đơn bếp:</p>
            <p>foodOrderId: {foodOrder.id} | orderId: {foodOrder.orderId}</p>
            <p>restaurantId: {foodOrder.restaurantId} | tableId: {foodOrder.tableId} | floorId: {foodOrder.floorId}</p>
            <p>createdAt: {foodOrder.createdAt}</p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 p-4 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          {onPrint ? (
            <button
              type="button"
              onClick={onPrint}
              className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 font-bold text-xs text-slate-700 transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4 text-slate-500" />
              <span>In phiếu bếp</span>
            </button>
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};

