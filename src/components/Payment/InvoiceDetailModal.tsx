import React, { useState } from 'react';
import {
  X,
  Receipt,
  User,
  Phone,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Banknote,
  ShoppingBag,
  Trash2,
  Loader2,
  Printer,
} from 'lucide-react';
import type { InvoiceDto } from '../../types/payment';
import { usePayment } from '../../context/PaymentContext';

interface InvoiceDetailModalProps {
  invoice: InvoiceDto | null;
  isOpen: boolean;
  onClose: () => void;
}

export const InvoiceDetailModal: React.FC<InvoiceDetailModalProps> = ({
  invoice,
  isOpen,
  onClose,
}) => {
  const { cancelInvoice, confirmDirectPayment } = usePayment();
  const [isCancelling, setIsCancelling] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  if (!isOpen || !invoice) return null;

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  const isPaid = (invoice.status || '').toUpperCase() === 'PAID';
  const methodUpper = (invoice.method || '').toUpperCase();
  const isCash = methodUpper === 'CASH' || methodUpper === 'DIRECT';

  const handleCancel = async () => {
    if (!window.confirm(`Bạn có chắc chắn muốn hủy hóa đơn #${invoice.id} không?`)) {
      return;
    }

    setIsCancelling(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      await cancelInvoice(invoice.id);
      setActionSuccess(`Đã hủy hóa đơn #${invoice.id} thành công!`);
    } catch (err: any) {
      setActionError(err?.message || `Lỗi khi hủy hóa đơn #${invoice.id}`);
    } finally {
      setIsCancelling(false);
    }
  };

  const handleConfirmDirect = async () => {
    if (!window.confirm(`Xác nhận đã nhận đủ tiền mặt cho hóa đơn #${invoice.id}?`)) {
      return;
    }

    setIsConfirming(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      await confirmDirectPayment(invoice.id);
      setActionSuccess(`Đã xác nhận thanh toán thành công hóa đơn #${invoice.id}!`);
    } catch (err: any) {
      setActionError(err?.message || `Lỗi khi xác nhận hóa đơn #${invoice.id}`);
    } finally {
      setIsConfirming(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      id={`invoice-detail-modal-${invoice.id}`}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#FAF7F5] border-b border-[#E8E0DA] px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#5C534E] text-white flex items-center justify-center shadow-sm">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  Chi Tiết Hóa Đơn #{invoice.id}
                </h3>
                {isPaid ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>PAID (ĐÃ THANH TOÁN)</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                    <span>UNPAID (CHƯA THANH TOÁN)</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 font-mono mt-0.5">
                DELETE /payment/api/invoice/{invoice.id}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 max-h-[calc(85vh-140px)] overflow-y-auto">
          {/* Action Messages */}
          {actionError && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Thao tác thất bại</p>
                <p className="mt-0.5">{actionError}</p>
              </div>
            </div>
          )}

          {actionSuccess && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2.5 text-xs text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Thành công</p>
                <p className="mt-0.5">{actionSuccess}</p>
              </div>
            </div>
          )}

          {/* Customer & Transaction Overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Customer Information */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
                <User className="w-3.5 h-3.5 text-blue-600" />
                <span>Thông tin khách hàng</span>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-500">Tên khách hàng:</span>
                  <span className="font-bold text-slate-900">{invoice.customerName || 'Khách vãng lai'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-500">Số điện thoại:</span>
                  <span className="font-mono font-bold text-slate-800 flex items-center gap-1">
                    <Phone className="w-3 h-3 text-slate-400" />
                    {invoice.customerPhone || '—'}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Mã nhân viên (Staff):</span>
                  <span className="font-mono font-semibold text-slate-700">
                    {invoice.employeeId || 'Hệ thống'}
                  </span>
                </div>
              </div>
            </div>

            {/* Payment & Time Details */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
                <CreditCard className="w-3.5 h-3.5 text-indigo-600" />
                <span>Phương thức & Thời gian</span>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-200/60 items-center">
                  <span className="text-slate-500">Hình thức:</span>
                  {isCash ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px]">
                      <Banknote className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Tiền mặt ({invoice.method || 'CASH'})</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 border border-blue-200 font-bold text-[11px]">
                      <CreditCard className="w-3.5 h-3.5 text-blue-600" />
                      <span>Chuyển khoản ({invoice.method || 'ONLINE'})</span>
                    </span>
                  )}
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-500 flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-slate-400" />
                    <span>Thời gian tạo:</span>
                  </span>
                  <span className="font-mono text-slate-700">{formatDate(invoice.createdAt)}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-400" />
                    <span>Cập nhật cuối:</span>
                  </span>
                  <span className="font-mono text-slate-700">{formatDate(invoice.updatedAt)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Invoice Details Table (lDetailDtos) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <ShoppingBag className="w-3.5 h-3.5 text-slate-500" />
                <span>Chi tiết các đơn đặt trong hóa đơn (lDetailDtos)</span>
              </h4>
              <span className="text-xs text-slate-500 font-medium">
                {invoice.lDetailDtos?.length || 0} đơn thành phần
              </span>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100/80 border-b border-slate-200 font-bold text-slate-600">
                    <th className="py-2.5 px-3 w-12 text-center">STT</th>
                    <th className="py-2.5 px-3">Mã đơn hàng (Order ID)</th>
                    <th className="py-2.5 px-3 text-right">Số tiền (Price)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoice.lDetailDtos && invoice.lDetailDtos.length > 0 ? (
                    invoice.lDetailDtos.map((detail, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-3 text-center text-slate-400 font-mono">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-slate-800 flex items-center gap-1.5">
                          <ShoppingBag className="w-3.5 h-3.5 text-blue-500" />
                          <span>Đơn đặt món #{detail.orderId}</span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                          {(detail.price || 0).toLocaleString('vi-VN')} đ
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={3} className="py-6 text-center text-slate-400">
                        Không có danh sách chi tiết đơn hàng (lDetailDtos rỗng)
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 font-bold border-t border-slate-200 text-slate-900">
                    <td colSpan={2} className="py-3 px-3 text-right text-xs">
                      TỔNG CỘNG HÓA ĐƠN (totalPrice):
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-sm text-emerald-700">
                      {(invoice.totalPrice || 0).toLocaleString('vi-VN')} đ
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="bg-[#FAF7F5] border-t border-[#E8E0DA] px-6 py-3.5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            <span>In Hóa Đơn</span>
          </button>

          <div className="flex items-center gap-2">
            {!isPaid && (
              <button
                type="button"
                disabled={isConfirming}
                onClick={handleConfirmDirect}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 shadow-2xs"
                title="Xác nhận khách đã thanh toán hóa đơn (GET /payment/api/invoice/confirm)"
              >
                {isConfirming ? (
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-100" />
                )}
                <span>Xác Nhận Đã Thu Tiền (Confirm)</span>
              </button>
            )}

            <button
              type="button"
              disabled={isCancelling}
              onClick={handleCancel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              {isCancelling ? (
                <Loader2 className="w-4 h-4 animate-spin text-rose-600" />
              ) : (
                <Trash2 className="w-4 h-4 text-rose-600" />
              )}
              <span>Xóa Hóa Đơn (DELETE)</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[#5C534E] hover:bg-[#4A433F] text-white text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
