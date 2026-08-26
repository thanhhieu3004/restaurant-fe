import React, { useState, useMemo, useEffect } from 'react';
import {
  Receipt,
  Search,
  RefreshCw,
  Phone,
  Calendar,
  CreditCard,
  Banknote,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Clock,
  Trash2,
  Eye,
  Loader2,
  X,
} from 'lucide-react';
import { usePayment } from '../../context/PaymentContext';
import type { InvoiceDto } from '../../types/payment';
import { InvoiceDetailModal } from './InvoiceDetailModal';

export const PaymentList: React.FC = () => {
  const {
    invoices,
    isLoading,
    error,
    activeSearchPhone,
    fetchAllInvoices,
    searchByCustomerPhone,
    cancelInvoice,
    confirmDirectPayment,
    resetSearch,
    clearError,
  } = usePayment();

  // Search input state
  const [searchInput, setSearchInput] = useState<string>('');

  // Filters
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedMethod, setSelectedMethod] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'NEWEST' | 'OLDEST' | 'AMOUNT_DESC' | 'AMOUNT_ASC'>('NEWEST');

  // Modal & Row Actions State
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceDto | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState<boolean>(false);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Load invoices on mount
  useEffect(() => {
    fetchAllInvoices();
  }, [fetchAllInvoices]);

  // Sync search input if activeSearchPhone changes
  useEffect(() => {
    setSearchInput(activeSearchPhone);
  }, [activeSearchPhone]);

  // Handle Search by phone submission
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setActionMessage(null);
    if (searchInput.trim()) {
      searchByCustomerPhone(searchInput.trim());
    } else {
      resetSearch();
    }
  };

  const handleClearSearch = () => {
    setSearchInput('');
    clearError();
    setActionMessage(null);
    resetSearch();
  };

  const handleOpenDetail = (inv: InvoiceDto, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSelectedInvoice(inv);
    setIsDetailModalOpen(true);
  };

  const handleCancelInvoice = async (inv: InvoiceDto, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(`Xác nhận hủy hóa đơn #${inv.id} của khách hàng "${inv.customerName || inv.customerPhone}"?`)) {
      return;
    }

    setActionLoadingId(inv.id);
    setActionMessage(null);
    clearError();

    try {
      await cancelInvoice(inv.id);
      setActionMessage({
        type: 'success',
        text: `Đã hủy hóa đơn #${inv.id} thành công qua API DELETE /payment/api/invoice/${inv.id}`,
      });
    } catch (err: any) {
      setActionMessage({
        type: 'error',
        text: err?.message || `Lỗi khi hủy hóa đơn #${inv.id}`,
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleConfirmInvoice = async (inv: InvoiceDto, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(`Xác nhận khách hàng đã thanh toán hóa đơn #${inv.id}?`)) {
      return;
    }

    setActionLoadingId(inv.id);
    setActionMessage(null);
    clearError();

    try {
      await confirmDirectPayment(inv.id);
      setActionMessage({
        type: 'success',
        text: `Đã xác nhận thanh toán hóa đơn #${inv.id} thành công qua API GET /payment/api/invoice/confirm?invoiceId=${inv.id}`,
      });
    } catch (err: any) {
      setActionMessage({
        type: 'error',
        text: err?.message || `Lỗi khi xác nhận thanh toán hóa đơn #${inv.id}`,
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  // Filtered & Sorted Invoices
  const filteredInvoices = useMemo(() => {
    return invoices
      .filter((inv) => {
        // Status filter
        if (selectedStatus !== 'ALL') {
          const st = (inv.status || '').toUpperCase();
          if (st !== selectedStatus) {
            return false;
          }
        }

        // Method filter
        if (selectedMethod !== 'ALL') {
          const m = (inv.method || '').toUpperCase();
          if (selectedMethod === 'CASH' && m !== 'CASH' && m !== 'DIRECT') {
            return false;
          }
          if (selectedMethod === 'ONLINE' && m !== 'ONLINE' && m !== 'QR' && m !== 'BANK_TRANSFER') {
            return false;
          }
          if (selectedMethod !== 'CASH' && selectedMethod !== 'ONLINE' && m !== selectedMethod) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'NEWEST') {
          return b.id - a.id;
        }
        if (sortBy === 'OLDEST') {
          return a.id - b.id;
        }
        if (sortBy === 'AMOUNT_DESC') {
          return (b.totalPrice || 0) - (a.totalPrice || 0);
        }
        if (sortBy === 'AMOUNT_ASC') {
          return (a.totalPrice || 0) - (b.totalPrice || 0);
        }
        return 0;
      });
  }, [invoices, selectedStatus, selectedMethod, sortBy]);

  // Aggregate Metrics according to invoice-api.md (UNPAID, PAID)
  const metrics = useMemo(() => {
    const totalCount = invoices.length;
    const paidInvoices = invoices.filter((i) => (i.status || '').toUpperCase() === 'PAID');
    const unpaidInvoices = invoices.filter((i) => (i.status || '').toUpperCase() === 'UNPAID');

    const totalRevenue = paidInvoices.reduce((sum, i) => sum + (i.totalPrice || 0), 0);
    const unpaidRevenue = unpaidInvoices.reduce((sum, i) => sum + (i.totalPrice || 0), 0);

    return {
      totalCount,
      paidCount: paidInvoices.length,
      unpaidCount: unpaidInvoices.length,
      totalRevenue,
      unpaidRevenue,
    };
  }, [invoices]);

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
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Top Banner Header */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#5C534E]/10 text-[#5C534E] text-xs font-semibold">
            <Receipt className="w-3.5 h-3.5" />
            <span>Phân Hệ Quản Lý Thanh Toán (Invoice API)</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <span>Quản Lý Hóa Đơn & Thanh Toán</span>
            <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-mono font-medium">
              /payment/api/invoice
            </span>
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl">
            Tương tác trực tiếp với API Payment backend: Lấy danh sách hóa đơn, Tra cứu hóa đơn theo SĐT khách hàng, Xem chi tiết và Hủy hóa đơn.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => {
              clearError();
              setActionMessage(null);
              if (activeSearchPhone) {
                searchByCustomerPhone(activeSearchPhone);
              } else {
                fetchAllInvoices();
              }
            }}
            title="Tải lại danh sách từ API backend"
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-2 shadow-2xs"
          >
            <RefreshCw className={`w-4 h-4 text-slate-600 ${isLoading ? 'animate-spin text-blue-600' : ''}`} />
            <span>Làm Mới (findAllDto)</span>
          </button>
        </div>
      </div>

      {/* API Error Alert Banner */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start justify-between gap-3 text-rose-800 text-xs animate-in fade-in">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-rose-900">Lỗi kết nối từ API Payment Backend</p>
              <p className="text-rose-700 mt-0.5">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              clearError();
              fetchAllInvoices();
            }}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shrink-0 transition-colors cursor-pointer text-xs"
          >
            Thử Lại
          </button>
        </div>
      )}

      {/* Action Success / Error Feedback */}
      {actionMessage && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-start justify-between gap-3 ${
            actionMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {actionMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span className="font-semibold">{actionMessage.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionMessage(null)}
            className="text-slate-400 hover:text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Overview Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Invoices */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Tổng Hóa Đơn
            </span>
            <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 tracking-tight">
              {metrics.totalCount}
            </span>
            <span className="text-xs font-medium text-slate-500">hóa đơn</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Dữ liệu từ API Payment</p>
        </div>

        {/* Paid Revenue */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/30 to-white shadow-2xs hover:border-emerald-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
              Đã Thanh Toán (PAID)
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-emerald-900 tracking-tight font-mono">
              {metrics.totalRevenue.toLocaleString('vi-VN')}
            </span>
            <span className="text-xs font-medium text-emerald-700">đ ({metrics.paidCount})</span>
          </div>
          <p className="text-[11px] text-emerald-700/80 mt-1">Hóa đơn thu tiền thành công</p>
        </div>

        {/* Unpaid Invoices */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/30 to-white shadow-2xs hover:border-amber-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">
              Chưa Thanh Toán (UNPAID)
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-amber-900 tracking-tight font-mono">
              {metrics.unpaidRevenue.toLocaleString('vi-VN')}
            </span>
            <span className="text-xs font-medium text-amber-700">đ ({metrics.unpaidCount})</span>
          </div>
          <p className="text-[11px] text-amber-700/80 mt-1">Đang chờ khách thanh toán</p>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
          {/* Search Box by Phone (GET /customer/{customerPhone}) */}
          <div className="lg:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm theo SĐT khách hàng (vd: 0912345678)..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5C534E]/20 focus:border-[#5C534E] focus:bg-white transition-all font-mono"
            />
            {searchInput && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="lg:col-span-2 px-3 py-2 bg-[#5C534E] hover:bg-[#4A433F] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Search className="w-3.5 h-3.5" />
            )}
            <span>Tìm Kiếm SĐT</span>
          </button>

          {/* Status Filter Tabs */}
          <div className="lg:col-span-3 flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200/80 overflow-x-auto">
            {[
              { id: 'ALL', label: 'Tất cả' },
              { id: 'PAID', label: 'PAID' },
              { id: 'UNPAID', label: 'UNPAID' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setSelectedStatus(st.id)}
                className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-medium text-center transition-all whitespace-nowrap cursor-pointer ${
                  selectedStatus === st.id
                    ? 'bg-white text-slate-900 font-bold shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {/* Method Filter */}
          <div className="lg:col-span-3 flex items-center gap-1.5">
            <select
              value={selectedMethod}
              onChange={(e) => setSelectedMethod(e.target.value)}
              className="w-1/2 py-2 px-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#5C534E]/20 focus:border-[#5C534E] cursor-pointer"
            >
              <option value="ALL">Mọi hình thức</option>
              <option value="CASH">Tiền mặt (CASH)</option>
              <option value="ONLINE">Chuyển khoản (ONLINE)</option>
            </select>

            {/* Sort Dropdown */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-1/2 py-2 px-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#5C534E]/20 focus:border-[#5C534E] cursor-pointer"
            >
              <option value="NEWEST">Mới nhất</option>
              <option value="OLDEST">Cũ nhất</option>
              <option value="AMOUNT_DESC">Tiền cao nhất</option>
              <option value="AMOUNT_ASC">Tiền thấp nhất</option>
            </select>
          </div>
        </form>

        {activeSearchPhone && (
          <div className="flex items-center justify-between bg-blue-50 px-3 py-1.5 rounded-lg text-xs text-blue-800">
            <span className="flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-blue-600" />
              <span>
                Đang hiển thị kết quả tra cứu hóa đơn theo SĐT: <strong>{activeSearchPhone}</strong> ({filteredInvoices.length} hóa đơn)
              </span>
            </span>
            <button
              type="button"
              onClick={handleClearSearch}
              className="text-xs font-bold text-blue-700 hover:underline cursor-pointer"
            >
              Xóa bộ lọc tra cứu (Xem tất cả)
            </button>
          </div>
        )}
      </div>

      {/* Main Invoices Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Mã Hóa Đơn (ID)</th>
                <th className="py-3 px-4">Khách Hàng (Customer)</th>
                <th className="py-3 px-4">Nhân Viên (Staff)</th>
                <th className="py-3 px-4">Hình Thức (Method)</th>
                <th className="py-3 px-4">Trạng Thái (Status)</th>
                <th className="py-3 px-4 text-center">Đơn Thành Phần</th>
                <th className="py-3 px-4 text-right">Tổng Tiền (totalPrice)</th>
                <th className="py-3 px-4 text-right">Thao Tác API</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 text-xs">
              {isLoading && filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-14 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Loader2 className="w-6 h-6 animate-spin text-[#5C534E]" />
                      <p className="font-semibold text-slate-700">Đang tải danh sách hóa đơn từ máy chủ...</p>
                    </div>
                  </td>
                </tr>
              ) : filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-14 text-center text-slate-400">
                    <div className="max-w-xs mx-auto space-y-2">
                      <Receipt className="w-8 h-8 text-slate-300 mx-auto" />
                      <p className="font-semibold text-slate-600">
                        {activeSearchPhone
                          ? `Không tìm thấy hóa đơn nào cho SĐT "${activeSearchPhone}"`
                          : 'Chưa có hóa đơn nào'}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {error
                          ? 'Có lỗi khi kết nối tới API máy chủ.'
                          : 'Hệ thống hiển thị trực tiếp dữ liệu từ API Payment.'}
                      </p>
                      {activeSearchPhone && (
                        <button
                          type="button"
                          onClick={handleClearSearch}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-xs transition-colors cursor-pointer mt-2"
                        >
                          Xem toàn bộ hóa đơn
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => {
                  const isActionLoading = actionLoadingId === inv.id;
                  const statusUpper = (inv.status || '').toUpperCase();
                  const isPaid = statusUpper === 'PAID';
                  const isCancelled = statusUpper === 'CANCELLED' || statusUpper === 'CANCELED';
                  const methodUpper = (inv.method || '').toUpperCase();
                  const isCash = methodUpper === 'CASH' || methodUpper === 'DIRECT';

                  return (
                    <tr
                      key={inv.id}
                      onClick={() => handleOpenDetail(inv)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                    >
                      {/* Invoice ID & Date */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-[#5C534E]/10 text-[#5C534E] font-bold flex items-center justify-center shrink-0">
                            <Receipt className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="font-mono font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                              #{inv.id}
                            </span>
                            <p className="text-[10px] text-slate-400 flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              <span>{formatDate(inv.createdAt)}</span>
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Customer Info */}
                      <td className="py-3.5 px-4">
                        <div>
                          <p className="font-bold text-slate-900">{inv.customerName || 'Khách vãng lai'}</p>
                          <p className="text-[11px] text-slate-500 font-mono flex items-center gap-1">
                            <Phone className="w-3 h-3 text-slate-400" />
                            <span>{inv.customerPhone || '—'}</span>
                          </p>
                        </div>
                      </td>

                      {/* Employee Info */}
                      <td className="py-3.5 px-4">
                        <span className="font-mono text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                          {inv.employeeId || 'Hệ thống'}
                        </span>
                      </td>

                      {/* Payment Method */}
                      <td className="py-3.5 px-4">
                        {isCash ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-xs">
                            <Banknote className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Tiền mặt</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 font-bold text-xs">
                            <CreditCard className="w-3.5 h-3.5 text-blue-600" />
                            <span>Chuyển khoản</span>
                          </span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        {isPaid ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>PAID</span>
                          </span>
                        ) : isCancelled ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold">
                            <XCircle className="w-3 h-3 text-rose-600" />
                            <span>CANCELLED</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-bold">
                            <Clock className="w-3 h-3 text-amber-600" />
                            <span>UNPAID</span>
                          </span>
                        )}
                      </td>

                      {/* Sub-order Count */}
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-block px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md font-mono text-[11px] font-semibold">
                          {inv.lDetailDtos?.length || 0} đơn
                        </span>
                      </td>

                      {/* Total Price */}
                      <td className="py-3.5 px-4 text-right">
                        <span className="font-mono font-bold text-slate-900 text-sm">
                          {(inv.totalPrice || 0).toLocaleString('vi-VN')} đ
                        </span>
                      </td>

                      {/* Action buttons */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Quick Confirm Paid (GET /payment/api/invoice/confirm?invoiceId={id}) */}
                          {!isPaid && !isCancelled && (
                            <button
                              type="button"
                              disabled={isActionLoading}
                              onClick={(e) => handleConfirmInvoice(inv, e)}
                              title={`Xác nhận đã thanh toán #${inv.id} (GET /payment/api/invoice/confirm?invoiceId=${inv.id})`}
                              className="p-1.5 rounded-lg text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              {isActionLoading ? (
                                <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                              ) : (
                                <CheckCircle2 className="w-4 h-4" />
                              )}
                            </button>
                          )}

                          {/* View Detail */}
                          <button
                            type="button"
                            onClick={(e) => handleOpenDetail(inv, e)}
                            title="Xem chi tiết hóa đơn"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Cancel Invoice (DELETE /payment/api/invoice/{id}) */}
                          {!isCancelled && (
                            <button
                              type="button"
                              disabled={isActionLoading}
                              onClick={(e) => handleCancelInvoice(inv, e)}
                              title={`Hủy hóa đơn #${inv.id} (DELETE /payment/api/invoice/${inv.id})`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              {isActionLoading ? (
                                <Loader2 className="w-4 h-4 animate-spin text-rose-600" />
                              ) : (
                                <Trash2 className="w-4 h-4" />
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invoice Detail Modal */}
      <InvoiceDetailModal
        invoice={selectedInvoice}
        isOpen={isDetailModalOpen}
        onClose={() => {
          setIsDetailModalOpen(false);
          setSelectedInvoice(null);
        }}
      />
    </div>
  );
};
