import React, { useState } from 'react';
import {
  X,
  CreditCard,
  CheckCircle2,
  DollarSign,
  Receipt,
  Store,
  MapPin,
  UtensilsCrossed,
  User,
  Phone,
  Clock,
  Printer,
  AlertCircle,
} from 'lucide-react';
import type { TableEntity, Floor, Restaurant } from '../../types/restaurant';
import type { OrderWithDetails } from '../../types/order';

interface TablePaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  table: TableEntity | null;
  floor: Floor | null;
  restaurant: Restaurant | null;
  orders: OrderWithDetails[];
}

export const TablePaymentModal: React.FC<TablePaymentModalProps> = ({
  isOpen,
  onClose,
  table,
  floor,
  restaurant,
  orders,
}) => {
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'BANK_TRANSFER' | 'CREDIT_CARD'>('CASH');
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [note, setNote] = useState<string>('');
  const [paidFeedback, setPaidFeedback] = useState<boolean>(false);

  if (!isOpen || !table) return null;

  // Aggregate all ordered dishes across orders of this table
  const allItems: {
    foodName: string;
    quantity: number;
    currentPrice: number;
    total: number;
    orderId: number;
  }[] = [];

  orders.forEach((order) => {
    (order.details || []).forEach((d) => {
      allItems.push({
        foodName: d.foodName,
        quantity: d.quantity,
        currentPrice: d.currentPrice,
        total: d.currentPrice * d.quantity,
        orderId: order.id,
      });
    });
  });

  const subTotal = orders.reduce((sum, o) => sum + (o.totalPrice || 0), 0);
  const discountAmount = (subTotal * discountPercent) / 100;
  const finalTotal = Math.max(0, subTotal - discountAmount);

  const handlePrint = () => {
    window.print();
  };

  const handleSimulatePayment = () => {
    // Note: Per user request, no backend API logic required for payment yet
    setPaidFeedback(true);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black flex items-center gap-2">
                <span>Thanh toán Bàn #{table.tableNumber || table.index}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                  {floor ? floor.name || `Tầng ${floor.index}` : 'Tầng'}
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                {restaurant?.name || 'Nhà hàng'} • Tổng {orders.length} đơn đặt món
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

        {paidFeedback ? (
          /* Payment Success Feedback Banner */
          <div className="p-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-black text-slate-900">
                Đã ghi nhận yêu cầu thanh toán!
              </h3>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                Bàn #{table.tableNumber || table.index} đã được kiểm tra đủ điều kiện thanh toán. (Hệ thống ghi nhận tại frontend theo yêu cầu, chưa kích hoạt API thanh toán).
              </p>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700 max-w-sm mx-auto text-left space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Số tiền:</span>
                <span className="font-bold text-slate-900">{finalTotal.toLocaleString('vi-VN')} đ</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Phương thức:</span>
                <span className="font-bold text-slate-900">
                  {paymentMethod === 'CASH' ? 'Tiền mặt' : paymentMethod === 'BANK_TRANSFER' ? 'Chuyển khoản QR' : 'Thẻ ngân hàng'}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handlePrint}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>In phiếu thanh toán</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        ) : (
          /* Payment Breakdown Content */
          <div className="p-6 space-y-5 flex-1 overflow-y-auto max-h-[70vh]">
            {/* Notice */}
            <div className="p-3.5 bg-blue-50/80 border border-blue-200 rounded-xl text-xs text-blue-900 flex items-start gap-2.5">
              <Receipt className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Đủ điều kiện thanh toán (Không có đơn WAIT_CONFIRM / COOKING):</p>
                <p className="text-[11px] text-blue-800 mt-0.5">
                  Tất cả các món ăn tại bàn đã hoàn tất chế biến và phục vụ. Bạn có thể đối soát và hoàn tất hóa đơn.
                </p>
              </div>
            </div>

            {/* Orders Summary List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <UtensilsCrossed className="w-3.5 h-3.5 text-slate-500" />
                  <span>Danh sách món cần thanh toán ({allItems.length} món)</span>
                </h4>
                <span className="text-xs text-slate-500">{orders.length} đơn</span>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 max-h-56 overflow-y-auto">
                {allItems.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-400">Không có món ăn nào.</div>
                ) : (
                  allItems.map((item, idx) => (
                    <div key={idx} className="p-3 flex items-center justify-between text-xs hover:bg-slate-50/50">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-800">{item.foodName}</span>
                          <span className="px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                            #ORD-{item.orderId}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400">
                          {item.currentPrice.toLocaleString('vi-VN')} đ × {item.quantity}
                        </span>
                      </div>
                      <span className="font-extrabold text-slate-900">
                        {item.total.toLocaleString('vi-VN')} đ
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 block">Phương thức thanh toán:</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'CASH', label: 'Tiền mặt', icon: DollarSign },
                  { id: 'BANK_TRANSFER', label: 'Chuyển khoản (QR)', icon: CreditCard },
                  { id: 'CREDIT_CARD', label: 'Thẻ POS', icon: Receipt },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id as any)}
                    className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                      paymentMethod === m.id
                        ? 'border-blue-600 bg-blue-50/70 text-blue-700 shadow-2xs'
                        : 'border-slate-200 bg-slate-50/50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <m.icon className="w-4 h-4" />
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Discount & Note */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Giảm giá (%):</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={discountPercent || ''}
                  onChange={(e) => setDiscountPercent(Math.min(100, Math.max(0, Number(e.target.value))))}
                  placeholder="0%"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Ghi chú thanh toán:</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ví dụ: Khách thanh toán hóa đơn VAT..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {/* Total Calculation Card */}
            <div className="p-4 bg-slate-900 text-white rounded-2xl space-y-2.5">
              <div className="flex justify-between text-xs text-slate-300">
                <span>Tạm tính (Subtotal):</span>
                <span className="font-semibold">{subTotal.toLocaleString('vi-VN')} đ</span>
              </div>
              {discountPercent > 0 && (
                <div className="flex justify-between text-xs text-emerald-400">
                  <span>Giảm giá ({discountPercent}%):</span>
                  <span>- {discountAmount.toLocaleString('vi-VN')} đ</span>
                </div>
              )}
              <div className="pt-2 border-t border-slate-800 flex justify-between items-baseline">
                <span className="text-sm font-bold text-slate-200">Tổng thanh toán:</span>
                <span className="text-2xl font-black text-emerald-400">
                  {finalTotal.toLocaleString('vi-VN')} đ
                </span>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={handlePrint}
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-slate-500" />
                <span>In tạm tính</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  onClick={handleSimulatePayment}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-lg shadow-emerald-600/20 flex items-center gap-2 cursor-pointer transition-all"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Xác nhận thanh toán ({finalTotal.toLocaleString('vi-VN')} đ)</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
