import React, { useState } from 'react';
import {
  X,
  ShoppingBag,
  User,
  MapPin,
  Clock,
  CheckCircle2,
  XCircle,
  ChefHat,
  Printer,
  Plus,
  Trash2,
  ShieldAlert,
} from 'lucide-react';
import { useOrder } from '../../context/OrderContext';
import { useMenu } from '../../context/MenuContext';
import type { OrderStatus, OrderDetailStatus } from '../../types/order';

interface OrderDetailModalProps {
  orderId: number | null;
  isOpen: boolean;
  onClose: () => void;
  onOpenReceipt: (orderId: number) => void;
}

export const OrderDetailModal: React.FC<OrderDetailModalProps> = ({
  orderId,
  isOpen,
  onClose,
  onOpenReceipt,
}) => {
  const {
    getOrderWithDetails,
    updateOrderStatus,
    updateOrderDetailStatus,
    addItemsToOrder,
    removeOrderDetailItem,
  } = useOrder();

  const { foods } = useMenu();

  // Add extra food inline drawer
  const [isAddingFood, setIsAddingFood] = useState<boolean>(false);
  const [selectedFoodId, setSelectedFoodId] = useState<number>(foods[0]?.id || 0);
  const [addQty, setAddQty] = useState<number>(1);
  const [actionFeedback, setActionFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  if (!isOpen || !orderId) return null;

  const order = getOrderWithDetails(orderId);
  if (!order) return null;

  const handleStatusChange = (newStatus: OrderStatus) => {
    setActionFeedback(null);
    const res = updateOrderStatus(order.id, newStatus);
    if (!res.success) {
      setActionFeedback({ type: 'error', msg: res.message || 'Chuyển trạng thái thất bại!' });
    } else {
      setActionFeedback({ type: 'success', msg: `Đã cập nhật trạng thái đơn thành '${newStatus}'!` });
    }
  };

  const handleDetailStatusChange = (foodId: number, newStatus: OrderDetailStatus) => {
    setActionFeedback(null);
    const res = updateOrderDetailStatus(order.id, foodId, newStatus);
    if (!res.success) {
      setActionFeedback({ type: 'error', msg: res.message || 'Cập nhật món ăn thất bại!' });
    } else {
      setActionFeedback({ type: 'success', msg: `Đã đổi trạng thái món sang '${newStatus}'` });
    }
  };

  const handleAddExtraFood = (e: React.FormEvent) => {
    e.preventDefault();
    setActionFeedback(null);

    const targetFood = foods.find((f) => f.id === Number(selectedFoodId));
    if (!targetFood) return;

    const res = addItemsToOrder(order.id, [
      {
        foodId: targetFood.id,
        foodName: targetFood.name,
        currentPrice: targetFood.price,
        quantity: addQty,
      },
    ]);

    if (res.success) {
      setActionFeedback({ type: 'success', msg: `Đã thêm ${addQty}x ${targetFood.name} vào đơn!` });
      setIsAddingFood(false);
      setAddQty(1);
    } else {
      setActionFeedback({ type: 'error', msg: res.message || 'Thêm món thất bại' });
    }
  };

  const handleRemoveItem = (foodId: number, foodName: string) => {
    if (confirm(`Bạn có chắc muốn xóa món '${foodName}' khỏi đơn hàng?`)) {
      removeOrderDetailItem(order.id, foodId);
    }
  };

  // Status badge styling helper
  const getOrderStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'WAIT_CONFIRM':
        return (
          <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold border border-amber-200">
            Chờ xác nhận
          </span>
        );
      case 'WAITING':
        return (
          <span className="px-3 py-1 rounded-full bg-yellow-100 text-yellow-800 text-xs font-bold border border-yellow-200">
            Đang chờ tiếp nhận
          </span>
        );
      case 'PENDING':
        return (
          <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-bold border border-blue-200">
            Đang chuẩn bị & Phục vụ
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-200">
            Đã hoàn thành
          </span>
        );
      case 'CANCELED':
        return (
          <span className="px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-bold border border-rose-200">
            Đã hủy
          </span>
        );
    }
  };

  const getDetailStatusBadge = (status: OrderDetailStatus) => {
    switch (status) {
      case 'WAIT_CONFIRM':
        return (
          <span className="px-2 py-0.5 rounded-full bg-yellow-50 text-yellow-700 border border-yellow-200 text-[10px] font-bold">
            Chờ xác nhận
          </span>
        );
      case 'COOKING':
        return (
          <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
            Bếp đang làm
          </span>
        );
      case 'COOKED':
        return (
          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
            Đã nấu xong (Sắp ra món)
          </span>
        );
      case 'SOLD_OUT':
        return (
          <span className="px-2 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200 text-[10px] font-bold">
            Hết món
          </span>
        );
      case 'CANCELED':
        return (
          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-bold">
            Đã hủy món
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold">
              #{order.id}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight">Chi tiết đơn hàng #{order.id}</h2>
                {getOrderStatusBadge(order.status)}
              </div>
              <p className="text-xs text-slate-300">
                {order.restaurantName} • {order.floorName} • {order.tableName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenReceipt(order.id)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-blue-400" />
              <span>In hóa đơn</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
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
              className="hover:underline text-[10px]"
            >
              Đóng
            </button>
          </div>
        )}

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Section 1: Customer & Order Meta Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div className="space-y-0.5">
              <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                <User className="w-3 h-3" /> Khách hàng
              </span>
              <p className="text-xs font-bold text-slate-800">{order.customerName}</p>
              <p className="text-[11px] text-slate-500">{order.customerPhone}</p>
            </div>

            <div className="space-y-0.5">
              <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                <MapPin className="w-3 h-3" /> Vị trí bàn
              </span>
              <p className="text-xs font-bold text-slate-800">{order.tableName}</p>
              <p className="text-[11px] text-slate-500">{order.floorName}</p>
            </div>

            <div className="space-y-0.5">
              <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                <Clock className="w-3 h-3" /> Thời gian khởi tạo
              </span>
              <p className="text-xs font-bold text-slate-800">
                {new Date(order.createdAt).toLocaleTimeString('vi-VN', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
              <p className="text-[11px] text-slate-500">
                {new Date(order.createdAt).toLocaleDateString('vi-VN')}
              </p>
            </div>

            <div className="space-y-0.5">
              <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                <ShoppingBag className="w-3 h-3" /> Tổng tiền đơn
              </span>
              <p className="text-sm font-extrabold text-blue-600">
                {order.totalPrice.toLocaleString('vi-VN')} đ
              </p>
              <p className="text-[11px] text-slate-500">{order.details.length} món ăn</p>
            </div>
          </div>

          {/* Section 2: Order Status Machine Action Controls */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                <span>Cập nhật trạng thái đơn hàng (Order State Machine)</span>
              </h3>
              <span className="text-[11px] text-slate-500 font-medium">
                Chuyển trạng thái hợp lệ từ: <b className="text-slate-800">{order.status}</b>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {order.status === 'WAITING' && (
                <>
                  <button
                    type="button"
                    onClick={() => handleStatusChange('PENDING')}
                    className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Xác nhận phục vụ (PENDING)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatusChange('COMPLETED')}
                    className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Thanh toán & Hoàn thành (COMPLETED)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatusChange('CANCELED')}
                    className="px-3.5 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Hủy đơn hàng (CANCELED)</span>
                  </button>
                </>
              )}

              {order.status === 'PENDING' && (
                <>
                  <button
                    type="button"
                    onClick={() => handleStatusChange('COMPLETED')}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-md shadow-emerald-500/20 flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Thanh toán & Hoàn thành đơn hàng (COMPLETED)</span>
                  </button>
                </>
              )}

              {(order.status === 'COMPLETED' || order.status === 'CANCELED') && (
                <div className="text-xs text-slate-500 italic flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>
                    Đơn hàng đã ở trạng thái kết thúc ({order.status}). Không thể thay đổi thêm.
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Section 3: Order Details List (Dishes & Kitchen Status) */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ChefHat className="w-4 h-4 text-blue-600" />
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Danh sách món ăn & Trạng thái Bếp nấu (Order Details)
                </h3>
              </div>

              {order.status !== 'COMPLETED' && order.status !== 'CANCELED' && (
                <button
                  type="button"
                  onClick={() => setIsAddingFood((prev) => !prev)}
                  className="px-3 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Gọi thêm món</span>
                </button>
              )}
            </div>

            {/* Inline Add Extra Food Drawer */}
            {isAddingFood && (
              <form
                onSubmit={handleAddExtraFood}
                className="p-4 bg-blue-50/60 border-b border-blue-200 flex flex-wrap items-center gap-3"
              >
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-[10px] font-bold text-blue-900 uppercase mb-1">
                    Chọn món ăn
                  </label>
                  <select
                    value={selectedFoodId}
                    onChange={(e) => setSelectedFoodId(Number(e.target.value))}
                    className="w-full px-3 py-1.5 bg-white border border-blue-300 rounded-lg text-xs font-medium text-slate-800 focus:outline-none"
                  >
                    {foods
                      .filter((f) => f.status === 'AVAILABLE')
                      .map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name} - {f.price.toLocaleString('vi-VN')} đ
                        </option>
                      ))}
                  </select>
                </div>

                <div className="w-24">
                  <label className="block text-[10px] font-bold text-blue-900 uppercase mb-1">
                    Số lượng
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={addQty}
                    onChange={(e) => setAddQty(Number(e.target.value))}
                    className="w-full px-3 py-1.5 bg-white border border-blue-300 rounded-lg text-xs font-bold text-slate-800"
                  />
                </div>

                <div className="flex items-center gap-2 pt-4">
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs cursor-pointer shadow-2xs"
                  >
                    Thêm vào đơn
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAddingFood(false)}
                    className="px-3 py-1.5 rounded-lg bg-slate-200 text-slate-700 font-semibold text-xs cursor-pointer"
                  >
                    Đóng
                  </button>
                </div>
              </form>
            )}

            {/* Table of Details */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100/70 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Món ăn (Food Name)</th>
                    <th className="px-4 py-3 text-center">Đơn giá</th>
                    <th className="px-4 py-3 text-center">Số lượng</th>
                    <th className="px-4 py-3 text-right">Thành tiền</th>
                    <th className="px-4 py-3 text-center">Trạng thái Bếp</th>
                    <th className="px-4 py-3 text-right">Thao tác bếp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {order.details.map((detail) => (
                    <tr key={detail.foodId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3 font-bold text-slate-800">
                        {detail.foodName}
                      </td>
                      <td className="px-4 py-3 text-center text-slate-600 font-medium">
                        {detail.currentPrice.toLocaleString('vi-VN')} đ
                      </td>
                      <td className="px-4 py-3 text-center font-bold text-slate-900">
                        x{detail.quantity}
                      </td>
                      <td className="px-4 py-3 text-right font-extrabold text-slate-900">
                        {(detail.currentPrice * detail.quantity).toLocaleString('vi-VN')} đ
                      </td>
                      <td className="px-4 py-3 text-center">
                        {getDetailStatusBadge(detail.status)}
                      </td>
                      <td className="px-4 py-3 text-right space-x-1">
                        {detail.status === 'COOKING' && (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDetailStatusChange(detail.foodId, 'COOKED')}
                              className="px-2 py-1 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-[11px] font-bold transition-colors cursor-pointer"
                              title="Đổi thành COOKED (Đã xong)"
                            >
                              ✓ COOKED
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDetailStatusChange(detail.foodId, 'SOLD_OUT')}
                              className="px-2 py-1 rounded bg-orange-100 hover:bg-orange-200 text-orange-800 text-[11px] font-bold transition-colors cursor-pointer"
                              title="Báo Hết món"
                            >
                              SOLD_OUT
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDetailStatusChange(detail.foodId, 'CANCELED')}
                              className="px-2 py-1 rounded bg-rose-100 hover:bg-rose-200 text-rose-800 text-[11px] font-bold transition-colors cursor-pointer"
                              title="Hủy món này"
                            >
                              Hủy
                            </button>
                          </div>
                        )}

                        {order.status !== 'COMPLETED' && order.status !== 'CANCELED' && (
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(detail.foodId, detail.foodName)}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors inline-block ml-1"
                            title="Xóa món khỏi đơn"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <div className="text-xs text-slate-500 font-medium">
            Cập nhật lần cuối:{' '}
            <span className="font-bold text-slate-800">
              {new Date(order.updatedAt).toLocaleTimeString('vi-VN')} -{' '}
              {new Date(order.updatedAt).toLocaleDateString('vi-VN')}
            </span>
          </div>

          <div className="flex items-center gap-2">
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
