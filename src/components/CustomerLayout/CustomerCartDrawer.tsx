import React, { useState, useEffect } from 'react';
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  Sparkles,
  Phone,
  User,
  MapPin,
  Clock,
  CheckCircle2,
  Gift,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import type { Food } from '../../types/food';
import type { Table, Floor, Restaurant } from '../../types/restaurant';
import { useCustomer } from '../../context/CustomerContext';

export interface CartItem {
  food: Food;
  quantity: number;
  notes?: string;
}

interface CustomerCartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (foodId: number, quantity: number) => void;
  onRemoveItem: (foodId: number) => void;
  onClearCart: () => void;
  selectedTable: { table: Table; floor: Floor; restaurant: Restaurant } | null;
  onSubmitOrder: (customerData: {
    customerName: string;
    customerPhone: string;
    note?: string;
  }) => Promise<number | void>;
}

export const CustomerCartDrawer: React.FC<CustomerCartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  selectedTable,
  onSubmitOrder,
}) => {
  const { customers, getLoyaltyPoints } = useCustomer();
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submittedOrderId, setSubmittedOrderId] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Auto look up customer when phone changes
  useEffect(() => {
    if (customerPhone.trim().length >= 9) {
      const matched = customers.find((c) => c.phone === customerPhone.trim());
      if (matched) {
        setCustomerName(matched.fullName);
      }
    }
  }, [customerPhone, customers]);

  if (!isOpen) return null;

  const subtotal = items.reduce(
    (sum, item) => sum + item.food.price * item.quantity,
    0
  );

  const matchedCustomer = customerPhone.trim().length >= 9
    ? customers.find((c) => c.phone === customerPhone.trim())
    : null;

  const currentPoints = matchedCustomer ? getLoyaltyPoints(matchedCustomer.id) : 0;
  const totalItemQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const estimatedPointsEarned = totalItemQuantity; // 1 món = +1 điểm

  const formatVND = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price);
  };

  const handleOrder = async () => {
    if (items.length === 0) return;
    if (!selectedTable) {
      setSubmitError('Chưa xác định thông tin bàn ăn!');
      return;
    }

    if (!customerPhone.trim()) {
      setSubmitError('Vui lòng nhập số điện thoại khách hàng!');
      return;
    }

    const phoneDigits = customerPhone.replace(/\D/g, '');
    if (phoneDigits.length < 9 || phoneDigits.length > 11) {
      setSubmitError('Số điện thoại không hợp lệ (vui lòng nhập 9 - 11 chữ số)!');
      return;
    }

    if (!customerName.trim()) {
      setSubmitError('Vui lòng nhập họ tên khách hàng!');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const orderId = await onSubmitOrder({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
      });

      if (orderId) {
        setSubmittedOrderId(orderId);
      }
    } catch (e: any) {
      console.error('Lỗi khi gửi yêu cầu đặt món:', e);
      setSubmitError(
        e?.message || 'Gửi yêu cầu đặt món thất bại. Vui lòng thử lại sau.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetSuccess = () => {
    setSubmittedOrderId(null);
    onClearCart();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col border-l border-slate-200">
          {/* Header */}
          <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold shadow-xs">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base leading-tight">Giỏ Hàng & Đặt Món</h3>
                <p className="text-xs text-slate-400">
                  {items.length} món ăn được chọn
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Success Confirmation Overlay */}
          {submittedOrderId ? (
            <div className="p-8 flex-1 flex flex-col items-center justify-center text-center space-y-6 bg-slate-50">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center animate-bounce shadow-md">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div className="space-y-2">
                <span className="inline-block px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs">
                  Gửi đơn thành công!
                </span>
                <h3 className="text-2xl font-black text-slate-900 tracking-tight">
                  Mã Đơn: #{submittedOrderId}
                </h3>
                <p className="text-xs text-slate-600 max-w-xs mx-auto leading-relaxed">
                  Đơn hàng đã được chuyển thẳng tới hệ thống bếp nấu (KDS). Vui lòng đợi trong giây lát!
                </p>
              </div>

              {selectedTable && (
                <div className="bg-white p-4 rounded-xl border border-slate-200 w-full text-left space-y-2 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Vị trí bàn:</span>
                    <span className="font-bold text-slate-900">
                      Bàn {selectedTable.table.tableNumber} - {selectedTable.floor.name}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Cơ sở:</span>
                    <span className="font-bold text-slate-900">{selectedTable.restaurant.name}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Thời gian gửi:</span>
                    <span className="font-bold text-slate-900">Mới xong</span>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleResetSuccess}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <span>Xem Trạng Thái Đơn Tại Bàn</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
              {/* Table Bar Indicator */}
              <div className="bg-blue-50 border-b border-blue-100 p-3.5 px-5 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-blue-900 font-semibold">
                  <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
                  {selectedTable ? (
                    <span>
                      <strong className="font-extrabold text-blue-950">
                        Bàn {selectedTable.table.tableNumber}
                      </strong>{' '}
                      • {selectedTable.floor.name} ({selectedTable.restaurant.name})
                    </span>
                  ) : (
                    <span className="text-rose-600 font-bold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Chưa xác định bàn
                    </span>
                  )}
                </div>
              </div>

              {/* Scrollable Items & Forms */}
              <div className="flex-1 overflow-y-auto p-5 space-y-6">
                {/* Cart Items List */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Món ăn đã chọn ({items.length})
                    </h4>
                    {items.length > 0 && (
                      <button
                        type="button"
                        onClick={onClearCart}
                        className="text-[11px] font-bold text-rose-600 hover:text-rose-700 cursor-pointer"
                      >
                        Xóa tất cả
                      </button>
                    )}
                  </div>

                  {items.length === 0 ? (
                    <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-8 text-center space-y-2">
                      <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
                      <p className="text-xs font-bold text-slate-600">Giỏ hàng của bạn đang trống</p>
                      <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                        Hãy chọn các món ăn ngon từ thực đơn để thêm vào giỏ.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {items.map((item) => (
                        <div
                          key={item.food.id}
                          className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 flex items-center justify-between gap-3 hover:border-slate-300 transition-all"
                        >
                          <img
                            src={item.food.url}
                            alt={item.food.name}
                            className="w-12 h-12 rounded-lg object-cover bg-slate-200 shrink-0"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src =
                                'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=300&q=80';
                            }}
                          />

                          <div className="flex-1 min-w-0 space-y-0.5">
                            <h5 className="text-xs font-bold text-slate-900 truncate">
                              {item.food.name}
                            </h5>
                            <p className="text-xs font-extrabold text-blue-600">
                              {formatVND(item.food.price)}
                            </p>
                            {item.notes && (
                              <p className="text-[10px] text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded italic truncate">
                                Ghi chú: {item.notes}
                              </p>
                            )}
                          </div>

                          {/* Controls */}
                          <div className="flex items-center gap-2 shrink-0">
                            <div className="flex items-center bg-white border border-slate-200 rounded-lg p-0.5">
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateQuantity(item.food.id, item.quantity - 1)
                                }
                                className="w-6 h-6 flex items-center justify-center text-slate-600 hover:bg-slate-100 rounded text-xs font-bold cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-6 text-center text-xs font-bold text-slate-900">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateQuantity(item.food.id, item.quantity + 1)
                                }
                                className="w-6 h-6 flex items-center justify-center text-slate-600 hover:bg-slate-100 rounded text-xs font-bold cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.food.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                              title="Xóa món này"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Customer Info Form */}
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center justify-between">
                    <span>Thông tin khách hàng & Tích điểm</span>
                    <span className="text-[10px] text-blue-600 font-semibold flex items-center gap-1">
                      <Gift className="w-3 h-3" /> Tích +{estimatedPointsEarned} điểm (1 món = +1 điểm)
                    </span>
                  </h4>

                  <div className="space-y-2.5">
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 mb-1 flex items-center gap-1">
                        <Phone className="w-3 h-3 text-slate-400" />
                        <span>Số điện thoại khách hàng <span className="text-rose-500">*</span></span>
                      </label>
                      <input
                        type="tel"
                        placeholder="Ví dụ: 0988123456"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-semibold text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-600 mb-1 flex items-center gap-1">
                        <User className="w-3 h-3 text-slate-400" />
                        <span>Họ tên khách hàng <span className="text-rose-500">*</span></span>
                      </label>
                      <input
                        type="text"
                        placeholder="Nhập tên của bạn..."
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-slate-900 font-medium"
                      />
                    </div>

                    {matchedCustomer && (
                      <div className="bg-emerald-50 border border-emerald-200/80 p-2.5 rounded-xl text-xs text-emerald-900 flex items-center justify-between">
                        <span className="font-semibold">
                          Thành viên: <strong className="font-bold">{matchedCustomer.fullName}</strong>
                        </span>
                        <span className="font-extrabold text-emerald-700 bg-white px-2 py-0.5 rounded-md shadow-2xs">
                          {currentPoints} điểm hiện có
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Fixed Footer Total & Submit */}
              <div className="p-5 bg-white border-t border-slate-200 space-y-3 shrink-0">
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between text-slate-500">
                    <span>Tổng tiền món:</span>
                    <span className="font-semibold text-slate-800">{formatVND(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Phí phục vụ & Thuế VAT:</span>
                    <span className="font-semibold text-emerald-600">Đã bao gồm (0₫)</span>
                  </div>
                  <div className="flex justify-between text-base font-extrabold text-slate-900 pt-2 border-t border-slate-100">
                    <span>Tổng thanh toán:</span>
                    <span className="text-xl font-black text-blue-600">{formatVND(subtotal)}</span>
                  </div>
                </div>

                {submitError && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3.5 rounded-xl text-xs flex items-start justify-between gap-2.5 shadow-2xs">
                    <div className="flex items-start gap-2 min-w-0 flex-1">
                      <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                      <span className="leading-relaxed font-medium break-words">{submitError}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSubmitError(null)}
                      className="text-rose-600 hover:text-rose-800 text-[11px] font-bold underline shrink-0 cursor-pointer pt-0.5"
                    >
                      Đóng
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleOrder}
                  disabled={items.length === 0 || isSubmitting}
                  className={`w-full py-3.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md ${
                    items.length > 0 && !isSubmitting
                      ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/25 active:scale-98'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {isSubmitting ? 'Đang gửi tới Bếp...' : 'GỬI YÊU CẦU ĐẶT MÓN NGAY'}
                  </span>
                </button>

                <p className="text-[10px] text-center text-slate-400 flex items-center justify-center gap-1">
                  <Clock className="w-3 h-3 text-slate-400" />
                  <span>Món ăn sẽ được chuyển ngay tới hệ thống bếp để chế biến</span>
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
