import React, { useState, useEffect } from 'react';
import {
  X,
  FileText,
  AlertCircle,
  Loader2,
  Utensils,
  Code,
  Receipt,
  ShieldCheck,
} from 'lucide-react';
import type { InvoiceDto } from '../../services/paymentApi';
import { fetchOrderById, type OrderDto } from '../../services/orderApi';

interface CustomerInvoiceOrderDetailModalProps {
  invoice: InvoiceDto | null;
  isOpen: boolean;
  onClose: () => void;
}

interface LoadedOrderInfo {
  orderId: number;
  orderDto: OrderDto | null;
  error?: string;
}

export const CustomerInvoiceOrderDetailModal: React.FC<CustomerInvoiceOrderDetailModalProps> = ({
  invoice,
  isOpen,
  onClose,
}) => {
  const [loadedOrders, setLoadedOrders] = useState<LoadedOrderInfo[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [showRawJson, setShowRawJson] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen || !invoice) {
      setLoadedOrders([]);
      return;
    }

    const orderIds = invoice.lDetailDtos && invoice.lDetailDtos.length > 0
      ? Array.from(new Set(invoice.lDetailDtos.map((d) => d.orderId)))
      : [];

    if (orderIds.length === 0) {
      setLoadedOrders([]);
      return;
    }

    let isMounted = true;
    setIsLoading(true);

    const loadOrders = async () => {
      const results: LoadedOrderInfo[] = [];
      for (const orderId of orderIds) {
        try {
          // Calling API in order-api.md: GET /order/api/order/{id}
          const dto = await fetchOrderById(orderId);
          results.push({ orderId, orderDto: dto });
        } catch (err: any) {
          console.warn(`[InvoiceDetailModal] Error fetching order #${orderId} from API order-api.md:`, err);
          results.push({
            orderId,
            orderDto: null,
            error: err?.message || `Không thể tải thông tin đơn hàng #${orderId}`,
          });
        }
      }
      if (isMounted) {
        setLoadedOrders(results);
        setIsLoading(false);
      }
    };

    loadOrders();

    return () => {
      isMounted = false;
    };
  }, [isOpen, invoice]);

  if (!isOpen || !invoice) return null;

  const formatDateTime = (isoStr?: string) => {
    if (!isoStr) return '—';
    try {
      const d = new Date(isoStr);
      return `${d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} ${d.toLocaleDateString(
        'vi-VN',
        { day: '2-digit', month: '2-digit', year: 'numeric' }
      )}`;
    } catch {
      return isoStr;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-10 flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold shadow-inner">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white tracking-tight">
                  Chi Tiết Hóa Đơn #{invoice.id}
                </h3>
                <span
                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                    invoice.status === 'PAID'
                      ? 'bg-emerald-500 text-white'
                      : invoice.status === 'UNPAID'
                      ? 'bg-amber-500 text-white'
                      : 'bg-rose-600 text-white'
                  }`}
                >
                  {invoice.status === 'PAID' ? 'ĐÃ THANH TOÁN' : invoice.status === 'UNPAID' ? 'CHƯA THANH TOÁN' : 'ĐÃ HỦY'}
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                API: GET /payment/api/invoice/customer/{invoice.customerPhone} & GET /order/api/order/&#123;id&#125;
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1 bg-slate-50/50">
          {/* Invoice Summary Card */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-blue-600" />
                <span>Thông tin hóa đơn (InvoiceDto)</span>
              </span>
              <span className="text-xs text-slate-400 font-mono">ID: #{invoice.id}</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <span className="text-slate-400 block text-[11px]">Khách hàng</span>
                <span className="font-bold text-slate-900 block truncate">{invoice.customerName || '—'}</span>
              </div>

              <div>
                <span className="text-slate-400 block text-[11px]">Số điện thoại</span>
                <span className="font-mono font-semibold text-slate-800 block">{invoice.customerPhone}</span>
              </div>

              <div>
                <span className="text-slate-400 block text-[11px]">Phương thức thanh toán</span>
                <span className="font-bold text-blue-700 block">
                  {(invoice.method || '').toUpperCase() === 'CASH' || (invoice.method || '').toUpperCase() === 'DIRECT' ? 'Tiền mặt (CASH)' : 'Chuyển khoản (ONLINE)'}
                </span>
              </div>

              <div>
                <span className="text-slate-400 block text-[11px]">Thời gian khởi tạo</span>
                <span className="font-medium text-slate-700 block">{formatDateTime(invoice.createdAt)}</span>
              </div>

              {invoice.employeeId && (
                <div>
                  <span className="text-slate-400 block text-[11px]">Nhân viên xử lý</span>
                  <span className="font-mono font-semibold text-slate-800 block">{invoice.employeeId}</span>
                </div>
              )}

              <div>
                <span className="text-slate-400 block text-[11px]">Tổng tiền hóa đơn</span>
                <span className="font-mono font-bold text-emerald-600 text-sm block">
                  {(invoice.totalPrice || 0).toLocaleString('vi-VN')}đ
                </span>
              </div>
            </div>
          </div>

          {/* Linked Order Details Section (Calling order-api.md GET /order/api/order/{id}) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Utensils className="w-4 h-4 text-emerald-600" />
                <span>Chi Tiết Đơn Gọi Món (Order API: order-api.md)</span>
              </h4>
              <span className="text-[11px] text-slate-500 font-mono">
                {invoice.lDetailDtos?.length || 0} đơn liên kết
              </span>
            </div>

            {isLoading ? (
              <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-2">
                <Loader2 className="w-6 h-6 animate-spin text-blue-600 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">
                  Đang truy vấn API order-api.md cho thông tin đơn hàng...
                </p>
                <p className="text-[11px] text-slate-400 font-mono">
                  Endpoint: GET /order/api/order/&#123;id&#125;
                </p>
              </div>
            ) : loadedOrders.length === 0 ? (
              <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center text-slate-400 text-xs">
                Không tìm thấy danh sách đơn hàng chi tiết liên kết với hóa đơn này.
              </div>
            ) : (
              <div className="space-y-3">
                {loadedOrders.map(({ orderId, orderDto, error }) => (
                  <div
                    key={orderId}
                    className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden space-y-0"
                  >
                    {/* Order Header */}
                    <div className="p-3.5 bg-slate-900 text-white flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-amber-300">
                          Đơn Hàng #{orderId}
                        </span>
                        {orderDto && (
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 text-[10px] font-semibold">
                            Trạng thái: {orderDto.status}
                          </span>
                        )}
                      </div>
                      {orderDto?.createdAt && (
                        <span className="text-[11px] text-slate-400 font-mono">
                          {formatDateTime(orderDto.createdAt)}
                        </span>
                      )}
                    </div>

                    {error ? (
                      <div className="p-4 bg-rose-50 text-rose-800 text-xs flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                        <span>{error}</span>
                      </div>
                    ) : orderDto && orderDto.orderDetailDtos && orderDto.orderDetailDtos.length > 0 ? (
                      <div className="divide-y divide-slate-100">
                        <div className="px-4 py-2 bg-slate-50 text-[11px] font-bold text-slate-500 grid grid-cols-12 uppercase tracking-wider">
                          <span className="col-span-5">Tên Món Ăn</span>
                          <span className="col-span-2 text-center">Số Lượng</span>
                          <span className="col-span-2 text-right">Đơn Giá</span>
                          <span className="col-span-3 text-right">Thành Tiền</span>
                        </div>

                        {orderDto.orderDetailDtos.map((item, idx) => {
                          const itemSubtotal = item.quantity * item.currentPrice;
                          return (
                            <div
                              key={idx}
                              className="px-4 py-3 text-xs grid grid-cols-12 items-center hover:bg-slate-50 transition-colors"
                            >
                              <div className="col-span-5 pr-2">
                                <p className="font-bold text-slate-900">{item.foodName}</p>
                                <span className="text-[10px] text-slate-400 font-mono">
                                  Trạng thái bếp: {item.status || 'COOKED'}
                                </span>
                              </div>

                              <div className="col-span-2 text-center font-mono font-bold text-slate-800">
                                x{item.quantity}
                              </div>

                              <div className="col-span-2 text-right font-mono text-slate-600">
                                {item.currentPrice.toLocaleString('vi-VN')}đ
                              </div>

                              <div className="col-span-3 text-right font-mono font-bold text-slate-900">
                                {itemSubtotal.toLocaleString('vi-VN')}đ
                              </div>
                            </div>
                          );
                        })}

                        {/* Order Subtotal */}
                        <div className="p-3 bg-slate-50/80 px-4 flex items-center justify-between text-xs font-bold">
                          <span className="text-slate-600">Tổng cộng đơn #{orderId}:</span>
                          <span className="font-mono text-sm text-blue-700">
                            {orderDto.orderDetailDtos
                              .reduce((sum, item) => sum + item.quantity * item.currentPrice, 0)
                              .toLocaleString('vi-VN')}đ
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 text-center text-slate-400 text-xs">
                        Không có chi tiết danh sách món ăn cho đơn hàng này.
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Developer Raw JSON Inspection Toggle */}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setShowRawJson(!showRawJson)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1.5 cursor-pointer"
            >
              <Code className="w-3.5 h-3.5" />
              <span>{showRawJson ? 'Ẩn thông tin API JSON Payload' : 'Xem thông tin API JSON Payload (Dev Inspect)'}</span>
            </button>

            {showRawJson && (
              <div className="mt-2 p-3 bg-slate-950 text-emerald-400 font-mono text-[10px] rounded-xl overflow-x-auto max-h-48 space-y-2 border border-slate-800">
                <div>
                  <p className="text-slate-400 font-bold mb-1">// Payment API Payload (InvoiceDto from payment-api.md):</p>
                  <pre>{JSON.stringify(invoice, null, 2)}</pre>
                </div>
                <div>
                  <p className="text-slate-400 font-bold mb-1">// Order API Response (OrderDto from order-api.md):</p>
                  <pre>{JSON.stringify(loadedOrders, null, 2)}</pre>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 bg-white border-t border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Hóa đơn hợp lệ từ Payment & Order Gateway</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
