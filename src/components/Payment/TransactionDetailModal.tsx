import React from 'react';
import {
  X,
  CreditCard,
  Receipt,
  User,
  Phone,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Hash,
  Banknote,
  Printer,
  Copy,
  Check,
} from 'lucide-react';
import type { TransactionEntity } from '../../types/payment';
import { getNextValidTransactionStatuses } from '../../types/payment';

interface TransactionDetailModalProps {
  transaction: TransactionEntity | null;
  isOpen: boolean;
  onClose: () => void;
}

export const TransactionDetailModal: React.FC<TransactionDetailModalProps> = ({
  transaction,
  isOpen,
  onClose,
}) => {
  const [copiedField, setCopiedField] = React.useState<string | null>(null);

  if (!isOpen || !transaction) return null;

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

  const handleCopy = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const statusUpper = (transaction.status || '').toUpperCase();
  const isPaid = statusUpper === 'PAID';

  return (
    <div
      id={`transaction-detail-modal-${transaction.id}`}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full overflow-hidden my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#FAF7F5] border-b border-[#E8E0DA] px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#5C534E] text-white flex items-center justify-center shadow-sm">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  Chi Tiết Giao Dịch #{transaction.id}
                </h3>
                {statusUpper === 'PAID' ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>PAID (ĐÃ THANH TOÁN)</span>
                  </span>
                ) : statusUpper === 'PENDING' ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold">
                    <Clock className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
                    <span>PENDING (ĐANG CHỜ XỬ LÝ)</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold">
                    <XCircle className="w-3.5 h-3.5 text-rose-600" />
                    <span>UNPAID (CHƯA THANH TOÁN)</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 font-mono mt-0.5">
                GET /payment/api/transaction (findAll)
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
        <div className="p-6 space-y-5 max-h-[calc(85vh-140px)] overflow-y-auto">
          {/* Main Transaction Highlight */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-center space-y-1">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Tổng Giá Trị Giao Dịch
            </span>
            <div className="text-2xl sm:text-3xl font-mono font-bold text-emerald-700">
              {(transaction.totalPrice || 0).toLocaleString('vi-VN')} đ
            </div>
            <p className="text-xs text-slate-500 flex items-center justify-center gap-1.5 pt-1">
              <span>Phương thức:</span>
              {(transaction.method || '').toUpperCase() === 'CASH' || (transaction.method || '').toUpperCase() === 'DIRECT' ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-xs">
                  <Banknote className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Tiền mặt ({transaction.method || 'CASH'})</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 font-bold text-xs">
                  <CreditCard className="w-3.5 h-3.5 text-blue-600" />
                  <span>Chuyển khoản ({transaction.method || 'ONLINE'})</span>
                </span>
              )}
            </p>
          </div>

          {/* Reference & Invoice ID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1">
                <Hash className="w-3.5 h-3.5 text-slate-400" />
                <span>Mã Tham Chiếu (Ref Code)</span>
              </span>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-slate-900 text-xs break-all">
                  {transaction.referenceCode || '—'}
                </span>
                {transaction.referenceCode && (
                  <button
                    type="button"
                    onClick={() => handleCopy(transaction.referenceCode, 'ref')}
                    className="p-1 text-slate-400 hover:text-slate-700 transition-colors shrink-0"
                    title="Sao chép mã tham chiếu"
                  >
                    {copiedField === 'ref' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1">
                <Receipt className="w-3.5 h-3.5 text-slate-400" />
                <span>Mã Hóa Đơn (Invoice ID)</span>
              </span>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-slate-900 text-xs">
                  #{transaction.invoiceId || '—'}
                </span>
                {transaction.invoiceId && (
                  <button
                    type="button"
                    onClick={() => handleCopy(String(transaction.invoiceId), 'inv')}
                    className="p-1 text-slate-400 hover:text-slate-700 transition-colors shrink-0"
                    title="Sao chép mã hóa đơn"
                  >
                    {copiedField === 'inv' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Customer Information */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
              <User className="w-3.5 h-3.5 text-blue-600" />
              <span>Thông Tin Khách Hàng</span>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-200/60">
                <span className="text-slate-500">Tên khách hàng:</span>
                <span className="font-bold text-slate-900">{transaction.customerName || 'Khách vãng lai'}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Số điện thoại:</span>
                <span className="font-mono font-bold text-slate-800 flex items-center gap-1">
                  <Phone className="w-3 h-3 text-slate-400" />
                  {transaction.customerPhone || '—'}
                </span>
              </div>
            </div>
          </div>

          {/* State Machine Transition Rule (transaction-api.md) */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 uppercase tracking-wider">
              <span>Luồng Trạng Thái (State Machine)</span>
              <span className="font-mono text-[11px] font-semibold text-slate-500">TransactionStatus</span>
            </div>
            <div className="flex items-center justify-between text-xs py-1 border-b border-slate-200/60">
              <span className="text-slate-500">Trạng thái hiện tại:</span>
              <span className="font-mono font-bold text-slate-900 px-2 py-0.5 rounded bg-slate-200">{statusUpper}</span>
            </div>
            <div className="text-xs text-slate-600 flex items-center justify-between pt-0.5">
              <span className="text-slate-500">Trạng thái chuyển đổi hợp lệ (nextValidStatuses):</span>
              {getNextValidTransactionStatuses(statusUpper).length > 0 ? (
                <div className="flex items-center gap-1">
                  {getNextValidTransactionStatuses(statusUpper).map((st) => (
                    <span key={st} className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-mono font-bold text-[11px]">
                      {st}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-slate-400 italic font-mono text-[11px]">
                  Không có (Terminal State)
                </span>
              )}
            </div>
          </div>

          {/* Time & Audit Details */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
              <Clock className="w-3.5 h-3.5 text-indigo-600" />
              <span>Thời Gian & Bản Ghi (Audit)</span>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-200/60">
                <span className="text-slate-500 flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-slate-400" />
                  <span>Thời gian tạo (createdAt):</span>
                </span>
                <span className="font-mono text-slate-700">{formatDate(transaction.createdAt)}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-slate-400" />
                  <span>Cập nhật lần cuối (updatedAt):</span>
                </span>
                <span className="font-mono text-slate-700">{formatDate(transaction.updatedAt)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="bg-[#FAF7F5] border-t border-[#E8E0DA] px-6 py-3.5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            <span>In Biên Lai GD</span>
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
  );
};
