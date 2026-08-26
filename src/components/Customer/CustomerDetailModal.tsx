import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  X,
  User,
  Phone,
  Trash2,
  Lock,
  Unlock,
  Loader2,
  RefreshCw,
  Clock,
  AlertCircle,
  Eye,
  Receipt,
} from 'lucide-react';
import { useCustomer } from '../../context/CustomerContext';
import type { Customer } from '../../types/customer';
import { fetchInvoicesByCustomerPhone, type InvoiceDto } from '../../services/paymentApi';
import { CustomerInvoiceOrderDetailModal } from './CustomerInvoiceOrderDetailModal';

interface CustomerDetailModalProps {
  customer: Customer | null;
  isOpen: boolean;
  onClose: () => void;
}

export const CustomerDetailModal: React.FC<CustomerDetailModalProps> = ({
  customer,
  isOpen,
  onClose,
}) => {
  const { deleteCustomer, blockCustomer, unblockCustomer } = useCustomer();

  const [isActionLoading, setIsActionLoading] = useState(false);

  // States for Customer Invoice History fetched from API in payment-api.md
  // Endpoint: GET /payment/api/invoice/customer/{customerPhone}
  const [apiInvoices, setApiInvoices] = useState<InvoiceDto[]>([]);
  const [isLoadingInvoices, setIsLoadingInvoices] = useState(false);
  const [invoiceError, setInvoiceError] = useState<string | null>(null);
  const [invoiceFilterStatus, setInvoiceFilterStatus] = useState<'ALL' | 'PAID' | 'UNPAID' | 'CANCELLED'>('ALL');
  const [selectedInvoiceForDetail, setSelectedInvoiceForDetail] = useState<InvoiceDto | null>(null);

  // Load customer invoice history via API in payment-api.md
  const loadCustomerInvoices = useCallback(async () => {
    if (!customer?.phone) {
      setApiInvoices([]);
      return;
    }
    setIsLoadingInvoices(true);
    setInvoiceError(null);
    try {
      const data = await fetchInvoicesByCustomerPhone(customer.phone);
      setApiInvoices(data || []);
    } catch (err: any) {
      console.warn('[CustomerDetailModal] Could not fetch invoices from payment-api.md:', err);
      setInvoiceError(err?.message || 'Không thể tải lịch sử hóa đơn từ API máy chủ');
    } finally {
      setIsLoadingInvoices(false);
    }
  }, [customer?.phone]);

  // Filtered invoices list by status
  const filteredInvoices = useMemo(() => {
    if (invoiceFilterStatus === 'ALL') return apiInvoices;
    return apiInvoices.filter((inv) => inv.status === invoiceFilterStatus);
  }, [apiInvoices, invoiceFilterStatus]);

  // Fetch invoices on modal open or customer change
  useEffect(() => {
    if (isOpen && customer?.phone) {
      loadCustomerInvoices();
    }
  }, [isOpen, customer?.phone, loadCustomerInvoices]);

  if (!isOpen || !customer) return null;

  const handleDelete = async () => {
    if (window.confirm(`Xác nhận xóa khách hàng "${customer.fullName}" (ID: #${customer.id}) qua API?`)) {
      setIsActionLoading(true);
      try {
        await deleteCustomer(customer.id);
        onClose();
      } catch (err: any) {
        alert(err?.message || 'Có lỗi khi xóa khách hàng');
      } finally {
        setIsActionLoading(false);
      }
    }
  };

  const handleToggleBlock = async () => {
    setIsActionLoading(true);
    try {
      if (customer.status === 'BLOCKED') {
        await unblockCustomer(customer.id);
      } else {
        await blockCustomer(customer.id);
      }
    } catch (err: any) {
      alert(err?.message || 'Có lỗi khi cập nhật trạng thái khóa của khách hàng');
    } finally {
      setIsActionLoading(false);
    }
  };

  const formatDate = (isoStr?: string) => {
    if (!isoStr) return '—';
    try {
      return new Date(isoStr).toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch {
      return isoStr;
    }
  };

  const isBlocked = customer.status === 'BLOCKED';

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
        <div className="fixed inset-0" onClick={isActionLoading ? undefined : onClose} />

        <div className="relative w-full max-w-3xl bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-10 flex flex-col max-h-[92vh]">
          {/* Header */}
          <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-lg shadow-inner">
                {customer.fullName ? customer.fullName.charAt(0).toUpperCase() : 'K'}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-white tracking-tight">{customer.fullName}</h3>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      customer.status === 'VIP'
                        ? 'bg-amber-400 text-slate-950'
                        : customer.status === 'ACTIVE'
                        ? 'bg-emerald-500 text-white'
                        : customer.status === 'BLOCKED'
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-700 text-slate-300'
                    }`}
                  >
                    {customer.status}
                  </span>
                </div>
                <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5 font-mono">
                  <Phone className="w-3 h-3 text-slate-400" />
                  <span>{customer.phone || 'Chưa có SĐT'}</span>
                  <span className="text-slate-600">•</span>
                  <span>ID: #{customer.id}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Block / Unblock Button */}
              {isBlocked ? (
                <button
                  type="button"
                  disabled={isActionLoading}
                  onClick={handleToggleBlock}
                  title="Mở khóa khách hàng (@PostMapping('/unblock/{id}'))"
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isActionLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Unlock className="w-3.5 h-3.5" />
                  )}
                  <span>Mở khóa khách hàng</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isActionLoading}
                  onClick={handleToggleBlock}
                  title="Khóa khách hàng (@PostMapping('/block/{id}'))"
                  className="p-2 rounded-xl bg-slate-800 hover:bg-rose-600 text-rose-400 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isActionLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Lock className="w-4 h-4" />
                  )}
                </button>
              )}

              {/* Delete Button */}
              <button
                type="button"
                disabled={isActionLoading}
                onClick={handleDelete}
                title="Xóa khách hàng qua API"
                className="p-2 rounded-xl bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              {/* Close Button */}
              <button
                type="button"
                disabled={isActionLoading}
                onClick={onClose}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Content Area */}
          <div className="p-6 space-y-6 overflow-y-auto flex-1 bg-slate-50/50">
            {/* Overview Profile Card */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-blue-600" />
                <span>Thông tin tài khoản (CustomerEntity)</span>
              </h4>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 block text-[11px]">Họ tên (fullName)</span>
                  <span className="font-semibold text-slate-800 truncate block">{customer.fullName}</span>
                </div>

                <div>
                  <span className="text-slate-400 block text-[11px]">Số điện thoại (phone)</span>
                  <span className="font-semibold text-slate-800 font-mono block">{customer.phone || '—'}</span>
                </div>

                <div>
                  <span className="text-slate-400 block text-[11px]">Trạng thái (status)</span>
                  <span className="font-bold text-slate-800 block">{customer.status}</span>
                </div>

                <div>
                  <span className="text-slate-400 block text-[11px]">Mã khách hàng (id)</span>
                  <span className="font-semibold text-slate-800 font-mono block">#{customer.id}</span>
                </div>

                {customer.createdAt && (
                  <div className="col-span-2 sm:col-span-2">
                    <span className="text-slate-400 block text-[11px]">Ngày tạo hồ sơ</span>
                    <span className="font-semibold text-slate-800 block">{formatDate(customer.createdAt)}</span>
                  </div>
                )}

                {customer.email && (
                  <div className="col-span-2 sm:col-span-2">
                    <span className="text-slate-400 block text-[11px]">Email</span>
                    <span className="font-semibold text-slate-800 block">{customer.email}</span>
                  </div>
                )}

                {customer.address && (
                  <div className="col-span-2 sm:col-span-4">
                    <span className="text-slate-400 block text-[11px]">Địa chỉ</span>
                    <span className="font-semibold text-slate-800 block">{customer.address}</span>
                  </div>
                )}

                {customer.note && (
                  <div className="col-span-2 sm:col-span-4 p-2.5 bg-amber-50/70 border border-amber-200/80 rounded-xl text-amber-900 text-xs italic">
                    <span className="font-bold not-italic text-amber-800">Ghi chú:</span> "{customer.note}"
                  </div>
                )}
              </div>
            </div>

            {/* Invoice History Section */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden space-y-0">
              {/* Header Banner for Customer Invoice History API */}
              <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-emerald-600" />
                    <h5 className="text-xs font-bold text-slate-900">
                      Lịch Sử Hóa Đơn Khách Hàng (Payment API)
                    </h5>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold font-mono">
                      {apiInvoices.length} hóa đơn
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 font-mono">
                    API: GET /payment/api/invoice/customer/{customer.phone || 'N/A'}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isLoadingInvoices}
                    onClick={loadCustomerInvoices}
                    title="Tải lại danh sách hóa đơn từ API"
                    className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold text-xs rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoadingInvoices ? 'animate-spin text-emerald-600' : ''}`} />
                    <span>{isLoadingInvoices ? 'Đang tải API...' : 'Tải lại'}</span>
                  </button>
                </div>
              </div>

              {/* Invoice Status Filter Bar */}
              <div className="px-4 py-2 bg-slate-100/60 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto text-xs">
                <span className="text-[11px] font-bold text-slate-500 mr-1 shrink-0">Lọc trạng thái:</span>
                {(
                  [
                    { key: 'ALL', label: 'Tất cả', count: apiInvoices.length },
                    { key: 'PAID', label: 'Đã thanh toán', count: apiInvoices.filter((i) => i.status === 'PAID').length },
                    { key: 'UNPAID', label: 'Chưa thanh toán', count: apiInvoices.filter((i) => i.status === 'UNPAID').length },
                    { key: 'CANCELLED', label: 'Đã hủy', count: apiInvoices.filter((i) => i.status === 'CANCELLED').length },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => setInvoiceFilterStatus(st.key)}
                    className={`px-2.5 py-1 rounded-lg font-semibold text-[11px] transition-all cursor-pointer whitespace-nowrap ${
                      invoiceFilterStatus === st.key
                        ? 'bg-slate-900 text-white shadow-2xs'
                        : 'bg-white text-slate-600 hover:bg-slate-200/70 border border-slate-200'
                    }`}
                  >
                    {st.label} ({st.count})
                  </button>
                ))}
              </div>

              {/* Error Banner */}
              {invoiceError && (
                <div className="p-3 bg-amber-50 border-b border-amber-200 text-amber-900 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>{invoiceError}</span>
                </div>
              )}

              {/* Invoice List */}
              {isLoadingInvoices ? (
                <div className="p-8 text-center space-y-2">
                  <Loader2 className="w-6 h-6 animate-spin text-emerald-600 mx-auto" />
                  <p className="text-xs font-semibold text-slate-600">
                    Đang tải danh sách hóa đơn từ API Payment Gateway...
                  </p>
                </div>
              ) : filteredInvoices.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs space-y-1">
                  <Receipt className="w-8 h-8 text-slate-300 mx-auto mb-1" />
                  <p className="font-semibold text-slate-600">Chưa có hóa đơn nào phù hợp.</p>
                  <p className="text-[11px] text-slate-400">
                    Tất cả hóa đơn phát sinh khi thanh toán sẽ hiển thị tại đây.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                  {filteredInvoices.map((inv) => {
                    const orderCount = inv.lDetailDtos ? inv.lDetailDtos.length : 0;
                    return (
                      <div
                        key={inv.id}
                        className="p-4 hover:bg-slate-50/80 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-bold text-slate-900 text-sm">
                              Hóa Đơn #{inv.id}
                            </span>

                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                inv.status === 'PAID'
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                  : inv.status === 'UNPAID'
                                  ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                  : 'bg-rose-100 text-rose-800 border border-rose-200'
                              }`}
                            >
                              {inv.status === 'PAID' ? 'Đã thanh toán' : inv.status === 'UNPAID' ? 'Chưa thanh toán' : 'Đã hủy'}
                            </span>

                            <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold text-[10px]">
                              {(inv.method || '').toUpperCase() === 'CASH' || (inv.method || '').toUpperCase() === 'DIRECT' ? 'Tiền mặt' : 'Chuyển khoản'}
                            </span>
                          </div>

                          <div className="flex items-center gap-3 text-[11px] text-slate-500 flex-wrap">
                            <span className="flex items-center gap-1 font-mono">
                              <Clock className="w-3 h-3 text-slate-400" />
                              {inv.createdAt ? new Date(inv.createdAt).toLocaleString('vi-VN') : '—'}
                            </span>

                            {inv.employeeId && (
                              <span className="font-mono">NV: {inv.employeeId}</span>
                            )}

                            <span className="font-semibold text-slate-700">
                              {orderCount} đơn hàng liên kết
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                          <div className="text-right">
                            <span className="text-[10px] text-slate-400 block uppercase">Tổng tiền</span>
                            <span className="font-mono font-bold text-emerald-600 text-sm">
                              {(inv.totalPrice || 0).toLocaleString('vi-VN')}đ
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedInvoiceForDetail(inv)}
                            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Xem chi tiết</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-3 bg-white border-t border-slate-200 flex items-center justify-between shrink-0">
            <p className="text-[11px] text-slate-400">
              Kết nối API Backend Customer & Payment Service
            </p>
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

      {/* Invoice & Order Detail Modal calling order-api.md GET /order/api/order/{id} */}
      {selectedInvoiceForDetail && (
        <CustomerInvoiceOrderDetailModal
          invoice={selectedInvoiceForDetail}
          isOpen={!!selectedInvoiceForDetail}
          onClose={() => setSelectedInvoiceForDetail(null)}
        />
      )}
    </>
  );
};

