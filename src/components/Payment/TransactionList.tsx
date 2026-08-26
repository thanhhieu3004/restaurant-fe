import React, { useState, useMemo } from 'react';
import {
  CreditCard,
  Search,
  RefreshCw,
  Phone,
  Calendar,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Clock,
  Eye,
  Loader2,
  Filter,
  ArrowUpDown,
  Receipt,
  Hash,
  X,
  Banknote,
  TrendingUp,
} from 'lucide-react';
import { usePayment } from '../../context/PaymentContext';
import type { TransactionEntity } from '../../types/payment';
import { TransactionDetailModal } from './TransactionDetailModal';

export const TransactionList: React.FC = () => {
  const {
    transactions,
    isTransactionLoading,
    transactionError,
    fetchAllTransactions,
    clearTransactionError,
  } = usePayment();

  // Search & Filter State
  const [searchInput, setSearchInput] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedMethod, setSelectedMethod] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'NEWEST' | 'OLDEST' | 'AMOUNT_DESC' | 'AMOUNT_ASC'>('NEWEST');

  // Fetch transactions when Admin Transaction page mounts
  React.useEffect(() => {
    fetchAllTransactions();
  }, [fetchAllTransactions]);

  // Modal State
  const [selectedTransaction, setSelectedTransaction] = useState<TransactionEntity | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState<boolean>(false);

  const handleOpenDetail = (tx: TransactionEntity, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSelectedTransaction(tx);
    setIsDetailModalOpen(true);
  };

  const handleClearSearch = () => {
    setSearchInput('');
  };

  // Filtered & Sorted Transactions
  const filteredTransactions = useMemo(() => {
    const query = searchInput.trim().toLowerCase();

    return transactions
      .filter((tx) => {
        // Status filter (UNPAID, PAID)
        if (selectedStatus !== 'ALL') {
          const st = (tx.status || '').toUpperCase();
          if (st !== selectedStatus) {
            return false;
          }
        }

        // Method filter
        if (selectedMethod !== 'ALL') {
          const m = (tx.method || '').toUpperCase();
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

        // Query search
        if (query) {
          const matchId = String(tx.id).includes(query);
          const matchInvoiceId = String(tx.invoiceId).includes(query);
          const matchRef = tx.referenceCode?.toLowerCase().includes(query);
          const matchCustomer = tx.customerName?.toLowerCase().includes(query);
          const matchPhone = tx.customerPhone?.toLowerCase().includes(query);

          if (!matchId && !matchInvoiceId && !matchRef && !matchCustomer && !matchPhone) {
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
  }, [transactions, searchInput, selectedStatus, selectedMethod, sortBy]);

  // Aggregate Metrics from real transaction data (PENDING, PAID, UNPAID)
  const metrics = useMemo(() => {
    const totalCount = transactions.length;
    const pendingList = transactions.filter(
      (t) => (t.status || '').toUpperCase() === 'PENDING'
    );
    const paidList = transactions.filter(
      (t) => (t.status || '').toUpperCase() === 'PAID'
    );
    const unpaidList = transactions.filter(
      (t) => (t.status || '').toUpperCase() === 'UNPAID'
    );

    const totalPendingAmount = pendingList.reduce(
      (sum, t) => sum + (t.totalPrice || 0),
      0
    );
    const totalPaidRevenue = paidList.reduce(
      (sum, t) => sum + (t.totalPrice || 0),
      0
    );
    const totalUnpaidAmount = unpaidList.reduce(
      (sum, t) => sum + (t.totalPrice || 0),
      0
    );

    return {
      totalCount,
      pendingCount: pendingList.length,
      paidCount: paidList.length,
      unpaidCount: unpaidList.length,
      totalPendingAmount,
      totalPaidRevenue,
      totalUnpaidAmount,
    };
  }, [transactions]);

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
            <CreditCard className="w-3.5 h-3.5" />
            <span>Phân Hệ Giao Dịch Thanh Toán (Transaction API)</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <span>Quản Lý Giao Dịch Thanh Toán</span>
            <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-mono font-medium">
              /payment/api/transaction
            </span>
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl">
            Theo dõi nhật ký các giao dịch thanh toán trực tiếp từ máy chủ backend (method <code>findAll</code>). Khớp mã hóa đơn, mã tham chiếu và trạng thái giao dịch thực tế.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            disabled={isTransactionLoading}
            onClick={() => {
              clearTransactionError();
              fetchAllTransactions();
            }}
            title="Tải lại danh sách giao dịch từ API backend"
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-2 shadow-2xs"
          >
            <RefreshCw
              className={`w-4 h-4 text-slate-600 ${
                isTransactionLoading ? 'animate-spin text-blue-600' : ''
              }`}
            />
            <span>Làm Mới (findAll)</span>
          </button>
        </div>
      </div>

      {/* Backend API Error Banner */}
      {transactionError && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start justify-between gap-3 text-rose-800 text-xs animate-in fade-in">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-rose-900">Lỗi kết nối từ API Transaction Backend</p>
              <p className="text-rose-700 mt-0.5">{transactionError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              clearTransactionError();
              fetchAllTransactions();
            }}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shrink-0 transition-colors cursor-pointer text-xs"
          >
            Thử Lại
          </button>
        </div>
      )}

      {/* Overview Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Transactions */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Tổng Giao Dịch
            </span>
            <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 tracking-tight">
              {metrics.totalCount}
            </span>
            <span className="text-xs font-medium text-slate-500">giao dịch</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Dữ liệu từ API Transaction</p>
        </div>

        {/* Pending Transactions */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/30 to-white shadow-2xs hover:border-amber-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">
              Đang Chờ (PENDING)
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-amber-900 tracking-tight font-mono">
              {metrics.totalPendingAmount.toLocaleString('vi-VN')}
            </span>
            <span className="text-xs font-medium text-amber-700">đ ({metrics.pendingCount})</span>
          </div>
          <p className="text-[11px] text-amber-700/80 mt-1">Trạng thái PENDING</p>
        </div>

        {/* Paid Transactions */}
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
              {metrics.totalPaidRevenue.toLocaleString('vi-VN')}
            </span>
            <span className="text-xs font-medium text-emerald-700">đ ({metrics.paidCount})</span>
          </div>
          <p className="text-[11px] text-emerald-700/80 mt-1">Trạng thái PAID</p>
        </div>

        {/* Unpaid Transactions */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-rose-200/80 bg-gradient-to-br from-rose-50/30 to-white shadow-2xs hover:border-rose-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-rose-800 uppercase tracking-wider">
              Chưa Thanh Toán (UNPAID)
            </span>
            <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-rose-900 tracking-tight font-mono">
              {metrics.totalUnpaidAmount.toLocaleString('vi-VN')}
            </span>
            <span className="text-xs font-medium text-rose-700">đ ({metrics.unpaidCount})</span>
          </div>
          <p className="text-[11px] text-rose-700/80 mt-1">Trạng thái UNPAID</p>
        </div>
      </div>

      {/* Search & Filters Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
          {/* Search Box */}
          <div className="lg:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm theo Mã GD, Mã Ref, Hóa đơn, Tên, SĐT..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5C534E]/20 focus:border-[#5C534E] focus:bg-white transition-all font-mono"
            />
            {searchInput && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Status Tabs */}
          <div className="lg:col-span-4 flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200/80 overflow-x-auto">
            {[
              { id: 'ALL', label: 'Tất cả' },
              { id: 'PENDING', label: 'PENDING' },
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
          <div className="lg:col-span-2">
            <select
              value={selectedMethod}
              onChange={(e) => setSelectedMethod(e.target.value)}
              className="w-full py-2 px-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#5C534E]/20 focus:border-[#5C534E] cursor-pointer"
            >
              <option value="ALL">Mọi phương thức</option>
              <option value="CASH">Tiền mặt (CASH)</option>
              <option value="ONLINE">Chuyển khoản (ONLINE)</option>
            </select>
          </div>

          {/* Sort Dropdown */}
          <div className="lg:col-span-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full py-2 px-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#5C534E]/20 focus:border-[#5C534E] cursor-pointer"
            >
              <option value="NEWEST">Mới nhất (ID giảm dần)</option>
              <option value="OLDEST">Cũ nhất (ID tăng dần)</option>
              <option value="AMOUNT_DESC">Số tiền cao nhất</option>
              <option value="AMOUNT_ASC">Số tiền thấp nhất</option>
            </select>
          </div>
        </div>

        {searchInput && (
          <div className="flex items-center justify-between bg-blue-50 px-3 py-1.5 rounded-lg text-xs text-blue-800">
            <span>
              Kết quả lọc theo từ khóa: <strong>"{searchInput}"</strong> ({filteredTransactions.length} giao dịch)
            </span>
            <button
              type="button"
              onClick={handleClearSearch}
              className="text-xs font-bold text-blue-700 hover:underline cursor-pointer"
            >
              Xóa từ khóa
            </button>
          </div>
        )}
      </div>

      {/* Main Transactions Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Mã GD (ID)</th>
                <th className="py-3 px-4">Mã Hóa Đơn (Invoice ID)</th>
                <th className="py-3 px-4">Mã Tham Chiếu (referenceCode)</th>
                <th className="py-3 px-4">Khách Hàng</th>
                <th className="py-3 px-4">Phương Thức</th>
                <th className="py-3 px-4">Trạng Thái (status)</th>
                <th className="py-3 px-4 text-right">Số Tiền (totalPrice)</th>
                <th className="py-3 px-4 text-right">Chi Tiết</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 text-xs">
              {isTransactionLoading && filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-14 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Loader2 className="w-6 h-6 animate-spin text-[#5C534E]" />
                      <p className="font-semibold text-slate-700">
                        Đang tải danh sách giao dịch từ máy chủ backend...
                      </p>
                    </div>
                  </td>
                </tr>
              ) : filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-14 text-center text-slate-400">
                    <div className="max-w-xs mx-auto space-y-2">
                      <CreditCard className="w-8 h-8 text-slate-300 mx-auto" />
                      <p className="font-semibold text-slate-600">
                        {searchInput
                          ? `Không tìm thấy giao dịch nào khớp với "${searchInput}"`
                          : 'Chưa có dữ liệu giao dịch nào'}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {transactionError
                          ? 'Có lỗi khi kết nối tới API Transaction máy chủ.'
                          : 'Dữ liệu được lấy trực tiếp từ API GET /payment/api/transaction.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => {
                  const statusUpper = (tx.status || '').toUpperCase();
                  const isPaid = statusUpper === 'PAID';

                  return (
                    <tr
                      key={tx.id}
                      onClick={() => handleOpenDetail(tx)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                    >
                      {/* Transaction ID & Created At */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-[#5C534E]/10 text-[#5C534E] font-bold flex items-center justify-center shrink-0">
                            <CreditCard className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="font-mono font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                              #{tx.id}
                            </span>
                            <p className="text-[10px] text-slate-400 flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              <span>{formatDate(tx.createdAt)}</span>
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Invoice ID */}
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">
                          <Receipt className="w-3 h-3 text-slate-500" />
                          <span>#{tx.invoiceId || '—'}</span>
                        </span>
                      </td>

                      {/* Reference Code */}
                      <td className="py-3.5 px-4">
                        <span className="font-mono text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded max-w-[160px] truncate block" title={tx.referenceCode}>
                          {tx.referenceCode || '—'}
                        </span>
                      </td>

                      {/* Customer Info */}
                      <td className="py-3.5 px-4">
                        <div>
                          <p className="font-bold text-slate-900">{tx.customerName || 'Khách vãng lai'}</p>
                          <p className="text-[11px] text-slate-500 font-mono flex items-center gap-1">
                            <Phone className="w-3 h-3 text-slate-400" />
                            <span>{tx.customerPhone || '—'}</span>
                          </p>
                        </div>
                      </td>

                      {/* Method */}
                      <td className="py-3.5 px-4">
                        {(tx.method || '').toUpperCase() === 'CASH' || (tx.method || '').toUpperCase() === 'DIRECT' ? (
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
                        {statusUpper === 'PAID' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>PAID</span>
                          </span>
                        ) : statusUpper === 'PENDING' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-bold">
                            <Clock className="w-3 h-3 text-amber-600 animate-pulse" />
                            <span>PENDING</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold">
                            <XCircle className="w-3 h-3 text-rose-600" />
                            <span>UNPAID</span>
                          </span>
                        )}
                      </td>

                      {/* Total Price */}
                      <td className="py-3.5 px-4 text-right">
                        <span className="font-mono font-bold text-slate-900 text-sm">
                          {(tx.totalPrice || 0).toLocaleString('vi-VN')} đ
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => handleOpenDetail(tx, e)}
                          title="Xem chi tiết giao dịch"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transaction Detail Modal */}
      <TransactionDetailModal
        transaction={selectedTransaction}
        isOpen={isDetailModalOpen}
        onClose={() => {
          setIsDetailModalOpen(false);
          setSelectedTransaction(null);
        }}
      />
    </div>
  );
};

export default TransactionList;
