import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  CreditCard,
  CheckCircle2,
  DollarSign,
  Receipt,
  UtensilsCrossed,
  Printer,
  AlertCircle,
  QrCode,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Check,
  Building2,
  Calendar,
  Sparkles,
} from 'lucide-react';
import type { TableEntity, Floor, Restaurant } from '../../types/restaurant';
import type { OrderWithDetails } from '../../types/order';
import type { InvoiceDto, OnlinePaymentResult, PaymentOrderDto } from '../../types/payment';
import { usePayment } from '../../context/PaymentContext';
import { fetchOrderToPayByTableApi } from '../../services/orderApi';

interface TablePaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPaymentSuccess?: () => void;
  table: TableEntity | null;
  floor: Floor | null;
  restaurant: Restaurant | null;
  orders: OrderWithDetails[];
}

type PaymentStep = 'SELECT' | 'CONFIRM_CASH' | 'ONLINE_QR' | 'SUCCESS';

export const TablePaymentModal: React.FC<TablePaymentModalProps> = ({
  isOpen,
  onClose,
  onPaymentSuccess,
  table,
  floor,
  restaurant,
  orders,
}) => {
  const { processDirectPayment, confirmDirectPayment, processOnlinePayment, fetchAllInvoices } = usePayment();

  const [step, setStep] = useState<PaymentStep>('SELECT');
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'ONLINE'>('CASH');
  const [cashGiven, setCashGiven] = useState<string>('');
  
  // Loading & error states
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Result payloads from APIs
  const [createdCashInvoice, setCreatedCashInvoice] = useState<InvoiceDto | null>(null);
  const [onlineResult, setOnlineResult] = useState<OnlinePaymentResult | null>(null);
  const [finalInvoice, setFinalInvoice] = useState<InvoiceDto | null>(null);

  // Reset modal state when opening
  useEffect(() => {
    if (isOpen) {
      setStep('SELECT');
      setPaymentMethod('CASH');
      setCashGiven('');
      setIsProcessing(false);
      setErrorMessage(null);
      setCreatedCashInvoice(null);
      setOnlineResult(null);
      setFinalInvoice(null);
    }
  }, [isOpen, table?.id]);

  // Lọc tất cả các chi tiết đơn món (order details) có trạng thái COOKED để hiển thị thanh toán
  const payableItems = useMemo(() => {
    const items: {
      foodName: string;
      quantity: number;
      currentPrice: number;
      total: number;
      orderId: number;
      status: string;
    }[] = [];

    orders.forEach((order) => {
      if (order.status === 'CANCELED' || order.status === 'COMPLETED') return;

      (order.details || []).forEach((d) => {
        // Lọc ra các chi tiết đơn món có trạng thái COOKED (Đã nấu xong)
        // Loại bỏ các món bị SOLD_OUT, WAIT_CONFIRM, COOKING, CANCELED
        const isCooked = d.status === 'COOKED' || (!d.status && order.status === 'COOKED');
        if (isCooked) {
          items.push({
            foodName: d.foodName,
            quantity: d.quantity,
            currentPrice: d.currentPrice,
            total: d.currentPrice * d.quantity,
            orderId: order.id,
            status: d.status || 'COOKED',
          });
        }
      });
    });

    return items;
  }, [orders]);

  // Map orderId -> Tổng số tiền của các chi tiết món COOKED trong đơn đó
  const orderCookedTotalMap = useMemo(() => {
    const map = new Map<number, number>();
    payableItems.forEach((item) => {
      map.set(item.orderId, (map.get(item.orderId) || 0) + item.total);
    });
    return map;
  }, [payableItems]);

  // Các đơn hàng có ít nhất 1 chi tiết món COOKED
  const payableOrders = useMemo(() => {
    return orders.filter((o) => orderCookedTotalMap.has(o.id));
  }, [orders, orderCookedTotalMap]);

  // Đếm số chi tiết đơn bị loại trừ (như SOLD_OUT, COOKING, WAIT_CONFIRM)
  const nonCookedItems = useMemo(() => {
    const items: { foodName: string; status: string; orderId: number }[] = [];
    orders.forEach((order) => {
      if (order.status === 'CANCELED' || order.status === 'COMPLETED') return;
      (order.details || []).forEach((d) => {
        const isCooked = d.status === 'COOKED' || (!d.status && order.status === 'COOKED');
        if (!isCooked) {
          items.push({
            foodName: d.foodName,
            status: d.status || order.status,
            orderId: order.id,
          });
        }
      });
    });
    return items;
  }, [orders]);

  // Tạm tính số tiền chỉ tính các chi tiết đơn món có trạng thái COOKED
  const subTotal = useMemo(() => {
    return payableItems.reduce((sum, item) => sum + item.total, 0);
  }, [payableItems]);

  const finalTotal = subTotal;

  // Quick cash options
  const parsedCashGiven = Number(cashGiven.replace(/\D/g, '')) || 0;
  const changeAmount = Math.max(0, parsedCashGiven - (createdCashInvoice?.totalPrice || finalTotal));

  if (!isOpen || !table) return null;

  // Build the InvoiceCreateRequest payload matching backend InvoiceCreateRequest
  // Chỉ gửi số tiền totalPrice của các chi tiết món COOKED cho từng đơn
  const buildInvoicePayload = (): PaymentOrderDto[] => {
    return payableOrders.map((order) => ({
      id: order.id,
      customerPhone: order.customerPhone || '0900000000',
      customerName: order.customerName || 'Khách tại bàn',
      tableId: order.tableId || table.id,
      floorId: order.floorId || floor?.id || 0,
      restaurantId: order.restaurantId || restaurant?.id || 0,
      totalPrice: orderCookedTotalMap.get(order.id) || 0,
    }));
  };

  /**
   * Handle Step 1: Initiate Payment
   * If CASH: calls POST /payment/api/invoice/direct, then goes to CONFIRM_CASH step
   * If ONLINE: calls POST /payment/api/invoice/online, then goes to ONLINE_QR step
   */
  const handleInitiatePayment = async () => {
    if (payableItems.length === 0) {
      setErrorMessage('Không có chi tiết đơn món nào ở trạng thái ĐÃ NẤU (COOKED) để thanh toán.');
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);

    const lOrderDtos = buildInvoicePayload();

    try {
      if (paymentMethod === 'CASH') {
        // Call API POST /payment/api/invoice/direct
        const invoice = await processDirectPayment({ lOrderDtos });
        setCreatedCashInvoice(invoice);
        setStep('CONFIRM_CASH');
      } else {
        // Call API POST /payment/api/invoice/online
        const result = await processOnlinePayment({ lOrderDtos });
        setOnlineResult(result);
        setFinalInvoice(result.invoice);
        setStep('ONLINE_QR');
      }
    } catch (err: any) {
      console.error('Lỗi khi khởi tạo thanh toán:', err);
      setErrorMessage(err?.message || 'Có lỗi xảy ra khi gửi yêu cầu thanh toán tới máy chủ.');
    } finally {
      setIsProcessing(false);
    }
  };

  /**
   * Handle Step 2 for CASH: Confirm Payment
   * Calls API GET /payment/api/invoice/confirm?invoiceId={invoiceId}
   */
  const handleConfirmCashPayment = async () => {
    if (!createdCashInvoice?.id) {
      setErrorMessage('Không tìm thấy mã hóa đơn để xác nhận.');
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);

    try {
      // Call API GET /payment/api/invoice/confirm?invoiceId={id}
      await confirmDirectPayment(createdCashInvoice.id);
      setFinalInvoice({
        ...createdCashInvoice,
        status: 'PAID',
      });
      setStep('SUCCESS');
      await fetchAllInvoices();
      if (onPaymentSuccess) {
        onPaymentSuccess();
      }
    } catch (err: any) {
      console.error('Lỗi khi xác nhận thanh toán tiền mặt:', err);
      setErrorMessage(err?.message || 'Không thể xác nhận hóa đơn tiền mặt trên hệ thống.');
    } finally {
      setIsProcessing(false);
    }
  };

  /**
   * Handle Finishing Online Payment
   */
  const handleFinishOnlinePayment = async () => {
    setStep('SUCCESS');
    await fetchAllInvoices();
    if (onPaymentSuccess) {
      onPaymentSuccess();
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleCloseModal = () => {
    if (step === 'SUCCESS' && onPaymentSuccess) {
      onPaymentSuccess();
    }
    onClose();
  };

  return (
    <div
      id="table-payment-modal-backdrop"
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        id="table-payment-modal-content"
        className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-8 animate-in fade-in zoom-in-95 duration-200"
      >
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
                {restaurant?.name || 'Nhà hàng'} • {payableItems.length} món đã nấu (COOKED) thuộc {payableOrders.length} đơn
              </p>
            </div>
          </div>
          <button
            id="close-payment-modal-btn"
            type="button"
            onClick={handleCloseModal}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error Alert if any */}
        {errorMessage && (
          <div className="mx-6 mt-4 p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-bold">Lỗi xử lý thanh toán:</p>
              <p className="text-[11px] text-red-700 mt-0.5">{errorMessage}</p>
            </div>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="text-red-500 hover:text-red-700 font-bold text-xs cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* ======================================================== */}
        {/* STEP 1: SELECT PAYMENT METHOD & CONFIRM PAYABLE DISHES  */}
        {/* ======================================================== */}
        {step === 'SELECT' && (
          <div className="p-6 space-y-5 flex-1 overflow-y-auto max-h-[75vh]">
            {/* Notice if there are excluded items (like SOLD_OUT or WAIT_CONFIRM/COOKING) */}
            {nonCookedItems.length > 0 && (
              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Đã loại trừ {nonCookedItems.length} chi tiết món chưa COOKED / HẾT MÓN (SOLD_OUT):</p>
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    Hệ thống sẽ <strong>chỉ gom các chi tiết món có trạng thái COOKED (Đã nấu xong)</strong> để thanh toán. Các chi tiết món có trạng thái <strong>SOLD_OUT (Hết món)</strong> hoặc chưa xong sẽ không được tính tiền.
                  </p>
                </div>
              </div>
            )}

            {/* Cooked Only Status Notice */}
            <div className="p-3.5 bg-emerald-50/80 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-start gap-2.5">
              <Receipt className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Phần hiển thị thanh toán các chi tiết món COOKED:</p>
                <p className="text-[11px] text-emerald-800 mt-0.5">
                  Chỉ danh sách món ăn đã hoàn tất chế biến (COOKED) được lọc ra và tính tiền. Món bị hết (SOLD_OUT) hoàn toàn bị loại bỏ khỏi tổng thanh toán.
                </p>
              </div>
            </div>

            {/* Orders Summary List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <UtensilsCrossed className="w-3.5 h-3.5 text-slate-500" />
                  <span>Danh sách chi tiết món ăn COOKED ({payableItems.length} món)</span>
                </h4>
                <span className="text-xs text-slate-500">{payableOrders.length} đơn</span>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 max-h-48 overflow-y-auto">
                {payableItems.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400 space-y-1">
                    <p className="font-semibold text-slate-500">Không có chi tiết đơn món nào ở trạng thái COOKED (Đã nấu xong).</p>
                    <p className="text-[11px]">Vui lòng hoàn tất nấu món tại bếp KDS trước khi thanh toán.</p>
                  </div>
                ) : (
                  payableItems.map((item, idx) => {
                    return (
                      <div key={idx} className="p-3 flex items-center justify-between text-xs hover:bg-slate-50/50">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-800">{item.foodName}</span>
                            <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-teal-100 text-teal-800 border border-teal-200">
                              COOKED (Đã nấu xong)
                            </span>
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
                    );
                  })
                )}
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 block">Chọn phương thức thanh toán:</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  id="select-cash-payment-btn"
                  type="button"
                  onClick={() => setPaymentMethod('CASH')}
                  className={`p-3.5 rounded-xl border text-xs font-bold flex items-center gap-3 transition-all cursor-pointer ${
                    paymentMethod === 'CASH'
                      ? 'border-emerald-600 bg-emerald-50/70 text-emerald-800 shadow-2xs ring-1 ring-emerald-500'
                      : 'border-slate-200 bg-slate-50/50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <div className={`p-2 rounded-lg ${paymentMethod === 'CASH' ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'}`}>
                    <DollarSign className="w-5 h-5" />
                  </div>
                  <div className="text-left">
                    <p className="font-extrabold">Tiền mặt (Direct)</p>
                    <p className="text-[11px] font-normal text-slate-500">Thu tiền trực tiếp & xác nhận qua API /confirm</p>
                  </div>
                </button>

                <button
                  id="select-online-payment-btn"
                  type="button"
                  onClick={() => setPaymentMethod('ONLINE')}
                  className={`p-3.5 rounded-xl border text-xs font-bold flex items-center gap-3 transition-all cursor-pointer ${
                    paymentMethod === 'ONLINE'
                      ? 'border-blue-600 bg-blue-50/70 text-blue-800 shadow-2xs ring-1 ring-blue-500'
                      : 'border-slate-200 bg-slate-50/50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <div className={`p-2 rounded-lg ${paymentMethod === 'ONLINE' ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-700'}`}>
                    <QrCode className="w-5 h-5" />
                  </div>
                  <div className="text-left">
                    <p className="font-extrabold">Chuyển khoản QR (Online)</p>
                    <p className="text-[11px] font-normal text-slate-500">Tạo mã VietQR chuyển khoản qua API /online</p>
                  </div>
                </button>
              </div>
            </div>

            {/* Total Calculation Card */}
            <div className="p-4 bg-slate-900 text-white rounded-2xl space-y-2.5">
              <div className="flex justify-between items-baseline">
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
                  id="start-payment-submit-btn"
                  type="button"
                  disabled={isProcessing || payableOrders.length === 0}
                  onClick={handleInitiatePayment}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-black shadow-lg shadow-emerald-600/20 flex items-center gap-2 cursor-pointer transition-all"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang xử lý API...</span>
                    </>
                  ) : paymentMethod === 'CASH' ? (
                    <>
                      <DollarSign className="w-4 h-4" />
                      <span>Tạo HĐ Tiền Mặt & Xác Nhận ({finalTotal.toLocaleString('vi-VN')} đ)</span>
                    </>
                  ) : (
                    <>
                      <QrCode className="w-4 h-4" />
                      <span>Tạo Mã QR Chuyển Khoản ({finalTotal.toLocaleString('vi-VN')} đ)</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* STEP 2: CONFIRM CASH PAYMENT (API /direct -> /confirm)    */}
        {/* ======================================================== */}
        {step === 'CONFIRM_CASH' && createdCashInvoice && (
          <div className="p-6 space-y-5 flex-1 overflow-y-auto max-h-[75vh]">
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 flex items-start gap-3">
              <div className="p-2 rounded-lg bg-emerald-600 text-white shrink-0">
                <DollarSign className="w-5 h-5" />
              </div>
              <div className="text-xs space-y-1">
                <p className="font-extrabold text-sm text-emerald-950">
                  Bước xác nhận thu tiền mặt (API /confirm)
                </p>
                <p className="text-emerald-800">
                  Hóa đơn <strong>#{createdCashInvoice.id}</strong> đã được tạo thành công qua API <code>/direct</code>.
                  Nhân viên cần xác nhận đã nhận đủ tiền từ khách hàng để hoàn tất qua API <code>/confirm</code>.
                </p>
              </div>
            </div>

            {/* Invoice Summary Card */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3 text-xs">
              <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                <span className="font-bold text-slate-600">Mã hóa đơn:</span>
                <span className="font-extrabold text-slate-900 text-sm">#{createdCashInvoice.id}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Khách hàng:</span>
                <span className="font-semibold text-slate-800">
                  {createdCashInvoice.customerName || 'Khách tại bàn'} ({createdCashInvoice.customerPhone || 'Không có SĐT'})
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Bàn / Tầng:</span>
                <span className="font-semibold text-slate-800">
                  Bàn #{table.tableNumber || table.index} - {floor?.name || `Tầng ${floor?.index || 1}`}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Trạng thái hiện tại:</span>
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                  {createdCashInvoice.status || 'UNPAID'} (Chờ thu tiền)
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-sm">
                <span className="font-extrabold text-slate-900">Số tiền cần thu:</span>
                <span className="font-black text-emerald-600 text-xl">
                  {createdCashInvoice.totalPrice.toLocaleString('vi-VN')} đ
                </span>
              </div>
            </div>

            {/* Cash Calculator / Change Helper */}
            <div className="space-y-2 p-4 bg-white border border-slate-200 rounded-2xl text-xs">
              <label className="font-bold text-slate-700 block">Tiền khách đưa (Tính tiền thừa trả lại):</label>
              <div className="flex gap-2">
                <input
                  id="cash-given-input"
                  type="text"
                  value={cashGiven}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '');
                    setCashGiven(val ? Number(val).toLocaleString('vi-VN') : '');
                  }}
                  placeholder="Nhập số tiền khách đưa (đ)..."
                  className="flex-1 p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:outline-none focus:border-emerald-500 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setCashGiven(createdCashInvoice.totalPrice.toLocaleString('vi-VN'))}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Vừa đủ
                </button>
              </div>

              {/* Quick Preset Buttons */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[100000, 200000, 500000, 1000000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCashGiven(preset.toLocaleString('vi-VN'))}
                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-semibold rounded-lg cursor-pointer"
                  >
                    {preset.toLocaleString('vi-VN')} đ
                  </button>
                ))}
              </div>

              {parsedCashGiven > 0 && (
                <div className="mt-3 p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl flex justify-between items-center text-xs">
                  <span className="font-bold text-emerald-900">Tiền thừa trả khách:</span>
                  <span className="font-black text-emerald-700 text-base">
                    {changeAmount.toLocaleString('vi-VN')} đ
                  </span>
                </div>
              )}
            </div>

            {/* Actions for Step 2 */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setStep('SELECT')}
                className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Quay lại</span>
              </button>

              <button
                id="confirm-cash-paid-btn"
                type="button"
                disabled={isProcessing}
                onClick={handleConfirmCashPayment}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-black shadow-lg shadow-emerald-600/20 flex items-center gap-2 cursor-pointer transition-all"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang gọi API /confirm...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Xác nhận đã nhận đủ tiền mặt (Gọi /confirm)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* STEP 2: ONLINE QR PAYMENT (API /online)                   */}
        {/* ======================================================== */}
        {step === 'ONLINE_QR' && onlineResult && (
          <div className="p-6 space-y-5 flex-1 overflow-y-auto max-h-[75vh]">
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl text-blue-900 flex items-start gap-3">
              <div className="p-2 rounded-lg bg-blue-600 text-white shrink-0">
                <QrCode className="w-5 h-5" />
              </div>
              <div className="text-xs space-y-1">
                <p className="font-extrabold text-sm text-blue-950">
                  Thanh toán chuyển khoản ngân hàng qua VietQR
                </p>
                <p className="text-blue-800">
                  {onlineResult.message || 'Vui lòng quét mã QR bên dưới để thực hiện thanh toán chuyển khoản.'}
                </p>
              </div>
            </div>

            {/* QR Code Presentation */}
            <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col items-center justify-center text-center space-y-4">
              <div className="p-3 bg-white rounded-2xl shadow-md border border-slate-200">
                {onlineResult.qrImageUrl ? (
                  <img
                    src={onlineResult.qrImageUrl}
                    alt="VietQR Code"
                    className="w-56 h-56 object-contain rounded-xl"
                  />
                ) : (
                  <div className="w-56 h-56 flex flex-col items-center justify-center text-slate-400 bg-slate-100 rounded-xl">
                    <QrCode className="w-16 h-16 text-blue-500" />
                    <span className="text-xs mt-2 font-bold text-slate-600">VietQR Generated</span>
                  </div>
                )}
              </div>

              <div className="space-y-1 max-w-sm">
                <div className="text-xs text-slate-500 font-medium">Mã tham chiếu / Nội dung:</div>
                <div className="font-mono text-sm font-extrabold text-blue-600 px-3 py-1 bg-blue-50 rounded-lg border border-blue-200 inline-block">
                  {onlineResult.referenceCode || `DH-${onlineResult.invoice?.id}`}
                </div>
              </div>

              <div className="text-slate-800 text-xs space-y-0.5">
                <p>Số tiền: <strong className="text-emerald-600 text-base font-black">{(onlineResult.invoice?.totalPrice || finalTotal).toLocaleString('vi-VN')} đ</strong></p>
                <p className="text-slate-500 text-[11px]">Bàn #{table.tableNumber || table.index} • Hóa đơn #{onlineResult.invoice?.id}</p>
              </div>
            </div>

            {/* Actions for Step 2 Online */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={handlePrint}
                className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>In mã QR</span>
              </button>

              <button
                id="finish-online-payment-btn"
                type="button"
                onClick={handleFinishOnlinePayment}
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black shadow-lg shadow-blue-600/20 flex items-center gap-2 cursor-pointer transition-all"
              >
                <Check className="w-4 h-4" />
                <span>Hoàn tất thanh toán QR</span>
              </button>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* STEP 3: PAYMENT SUCCESS FEEDBACK & RECEIPT PRINT          */}
        {/* ======================================================== */}
        {step === 'SUCCESS' && (
          <div className="p-8 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto ring-8 ring-emerald-50">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-black text-slate-900">
                Thanh toán thành công!
              </h3>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                Hóa đơn <strong>#{finalInvoice?.id || createdCashInvoice?.id || onlineResult?.invoice?.id}</strong> cho Bàn #{table.tableNumber || table.index} đã được hoàn tất và ghi nhận trạng thái <strong>PAID</strong> trên hệ thống.
              </p>
            </div>

            {/* Success Summary Info */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-700 max-w-md mx-auto text-left space-y-2">
              <div className="flex justify-between items-center pb-2 border-b border-slate-200 font-bold">
                <span className="text-slate-500">Mã hóa đơn:</span>
                <span className="text-slate-900">#{finalInvoice?.id || createdCashInvoice?.id || onlineResult?.invoice?.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tổng tiền thanh toán:</span>
                <span className="font-extrabold text-emerald-600 text-sm">
                  {(finalInvoice?.totalPrice || createdCashInvoice?.totalPrice || finalTotal).toLocaleString('vi-VN')} đ
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Phương thức:</span>
                <span className="font-bold text-slate-900">
                  {paymentMethod === 'CASH' ? 'Tiền mặt (DIRECT - Đã xác nhận /confirm)' : 'Chuyển khoản VietQR (ONLINE)'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Trạng thái:</span>
                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                  PAID (Đã thanh toán)
                </span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handlePrint}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer transition-all"
              >
                <Printer className="w-4 h-4" />
                <span>In phiếu hóa đơn</span>
              </button>
              <button
                id="close-success-payment-btn"
                type="button"
                onClick={handleCloseModal}
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-md transition-all"
              >
                Đóng & Hoàn tất
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
