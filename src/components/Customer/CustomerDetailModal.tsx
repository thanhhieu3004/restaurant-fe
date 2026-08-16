import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  X,
  User,
  Phone,
  Calendar,
  Award,
  ShoppingBag,
  History,
  Plus,
  Edit,
  Trash2,
  Lock,
  Unlock,
  Loader2,
  RefreshCw,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Eye,
  MapPin,
  Users as UsersIcon,
  Receipt,
} from 'lucide-react';
import { useCustomer } from '../../context/CustomerContext';
import { useOrder } from '../../context/OrderContext';
import { useReservation } from '../../context/ReservationContext';
import { useRestaurant } from '../../context/RestaurantContext';
import type { Customer } from '../../types/customer';
import { getMembershipTier } from '../../types/customer';
import type { ReserveEntity, ReserveStatus } from '../../types/reservation';
import { ReservationDetailModal } from '../Reservation/ReservationDetailModal';
import { fetchInvoicesByCustomerPhone, type InvoiceDto } from '../../services/paymentApi';
import { CustomerInvoiceOrderDetailModal } from './CustomerInvoiceOrderDetailModal';

interface CustomerDetailModalProps {
  customer: Customer | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (customer: Customer) => void;
  onAdjustPoints: (customer: Customer) => void;
  initialTab?: 'points' | 'orders' | 'invoices' | 'reservations';
}

export const CustomerDetailModal: React.FC<CustomerDetailModalProps> = ({
  customer,
  isOpen,
  onClose,
  onEdit,
  onAdjustPoints,
  initialTab = 'points',
}) => {
  const { getLoyaltyPoints, getTransactions, deleteCustomer, blockCustomer, unblockCustomer } = useCustomer();
  const { orders } = useOrder();
  const {
    reservations,
    fetchReservationsByCustomerPhone,
    checkinReservation,
    cancelReservation,
  } = useReservation();
  const { restaurants } = useRestaurant();

  const [activeTab, setActiveTab] = useState<'points' | 'orders' | 'invoices' | 'reservations'>(initialTab);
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


  // States for Customer Reservation History fetched from backend API
  // Endpoint: GET /reservation/api/reservation/customer/{customerPhone}
  const [apiReservations, setApiReservations] = useState<ReserveEntity[]>([]);
  const [isLoadingReservations, setIsLoadingReservations] = useState(false);
  const [reservationError, setReservationError] = useState<string | null>(null);
  const [reservationFilterStatus, setReservationFilterStatus] = useState<'ALL' | ReserveStatus>('ALL');
  const [selectedReservationDetail, setSelectedReservationDetail] = useState<ReserveEntity | null>(null);
  const [actionReservationId, setActionReservationId] = useState<number | null>(null);

  // Load customer reservation history via API
  const loadCustomerReservations = useCallback(async () => {
    if (!customer?.phone) {
      setApiReservations([]);
      return;
    }
    setIsLoadingReservations(true);
    setReservationError(null);
    try {
      const data = await fetchReservationsByCustomerPhone(customer.phone);
      setApiReservations(data || []);
    } catch (err: any) {
      console.warn('[CustomerDetailModal] Could not fetch reservations from API:', err);
      setReservationError(err?.message || 'Không thể tải lịch đặt bàn từ API máy chủ');
    } finally {
      setIsLoadingReservations(false);
    }
  }, [customer?.phone, fetchReservationsByCustomerPhone]);

  // Sync initialTab when modal opens
  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  // Fetch reservations and invoices on modal open or customer change
  useEffect(() => {
    if (isOpen && customer?.phone) {
      loadCustomerReservations();
      loadCustomerInvoices();
    }
  }, [isOpen, customer?.phone, loadCustomerReservations, loadCustomerInvoices]);

  // Compute merged reservation list (combining API response with context list for safety)
  const cleanCustomerPhone = customer?.phone ? customer.phone.replace(/\s+/g, '') : '';

  const combinedReservations = useMemo(() => {
    if (!customer) return [];
    const listMap = new Map<number, ReserveEntity>();

    // 1. Add API fetched items
    apiReservations.forEach((r) => listMap.set(r.id, r));

    // 2. Fallback/Merge items from global context matching this customer
    reservations.forEach((r) => {
      const matchesPhone =
        cleanCustomerPhone &&
        r.customerPhone &&
        r.customerPhone.replace(/\s+/g, '') === cleanCustomerPhone;
      const matchesName =
        r.customerName &&
        customer.fullName &&
        r.customerName.toLowerCase().includes(customer.fullName.toLowerCase());

      if (matchesPhone || matchesName) {
        if (!listMap.has(r.id)) {
          listMap.set(r.id, r);
        }
      }
    });

    const result = Array.from(listMap.values());
    return result.sort(
      (a, b) => new Date(b.checkin || b.createdAt).getTime() - new Date(a.checkin || a.createdAt).getTime()
    );
  }, [apiReservations, reservations, cleanCustomerPhone, customer]);

  // Filtered list by status
  const filteredCustomerReservations = useMemo(() => {
    if (reservationFilterStatus === 'ALL') return combinedReservations;
    return combinedReservations.filter((r) => r.status === reservationFilterStatus);
  }, [combinedReservations, reservationFilterStatus]);

  if (!isOpen || !customer) return null;

  const points = getLoyaltyPoints(customer.id);
  const tierInfo = getMembershipTier(points);
  const transactions = getTransactions(customer.id);

  // Filter Orders for this customer
  const customerOrders = orders.filter(
    (o) =>
      (cleanCustomerPhone && o.customerPhone && o.customerPhone.replace(/\s+/g, '') === cleanCustomerPhone) ||
      (o.customerName && customer.fullName && o.customerName.toLowerCase().includes(customer.fullName.toLowerCase()))
  );

  // Stats
  const totalSpent = customerOrders
    .filter((o) => o.status !== 'CANCELED')
    .reduce((sum, o) => sum + (o.totalPrice || 0), 0);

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

  const handleCheckinReservation = async (rId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setActionReservationId(rId);
    try {
      await checkinReservation(rId);
      await loadCustomerReservations();
    } catch (err: any) {
      alert(err?.message || 'Lỗi khi check-in lịch đặt bàn');
    } finally {
      setActionReservationId(null);
    }
  };

  const handleCancelReservation = async (rId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm(`Xác nhận hủy lịch đặt bàn #${rId} của khách hàng ${customer.fullName}?`)) {
      setActionReservationId(rId);
      try {
        await cancelReservation(rId);
        await loadCustomerReservations();
      } catch (err: any) {
        alert(err?.message || 'Lỗi khi hủy lịch đặt bàn');
      } finally {
        setActionReservationId(null);
      }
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

  // Progress to next tier
  let progressPercent = 100;
  let pointsToNext = 0;
  if (tierInfo.nextTierPoints) {
    const range = tierInfo.nextTierPoints - tierInfo.minPoints;
    const currentInRange = points - tierInfo.minPoints;
    progressPercent = Math.min(100, Math.max(0, Math.round((currentInRange / range) * 100)));
    pointsToNext = tierInfo.nextTierPoints - points;
  }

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
              <button
                type="button"
                disabled={isActionLoading}
                onClick={handleToggleBlock}
                title={isBlocked ? 'Mở khóa khách hàng (Unblock)' : 'Khóa khách hàng (Block)'}
                className={`p-2 rounded-xl text-slate-300 hover:text-white transition-colors cursor-pointer disabled:opacity-50 ${
                  isBlocked ? 'bg-rose-900 hover:bg-emerald-600' : 'bg-slate-800 hover:bg-rose-600'
                }`}
              >
                {isActionLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isBlocked ? (
                  <Unlock className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Lock className="w-4 h-4 text-rose-400" />
                )}
              </button>

              {/* Edit Button */}
              <button
                type="button"
                disabled={isActionLoading}
                onClick={() => onEdit(customer)}
                title="Sửa thông tin khách hàng"
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                <Edit className="w-4 h-4" />
              </button>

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
            {/* Overview Profile & Loyalty Card */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              {/* Customer Details Card (7 cols) */}
              <div className="md:col-span-7 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-blue-600" />
                  <span>Thông tin tài khoản (CustomerEntity)</span>
                </h4>

                <div className="grid grid-cols-2 gap-3 text-xs">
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
                    <div className="col-span-2">
                      <span className="text-slate-400 block text-[11px]">Ngày tạo hồ sơ</span>
                      <span className="font-semibold text-slate-800 block">{formatDate(customer.createdAt)}</span>
                    </div>
                  )}

                  {customer.email && (
                    <div className="col-span-2">
                      <span className="text-slate-400 block text-[11px]">Email</span>
                      <span className="font-semibold text-slate-800 block">{customer.email}</span>
                    </div>
                  )}

                  {customer.address && (
                    <div className="col-span-2">
                      <span className="text-slate-400 block text-[11px]">Địa chỉ</span>
                      <span className="font-semibold text-slate-800 block">{customer.address}</span>
                    </div>
                  )}

                  {customer.note && (
                    <div className="col-span-2 p-2.5 bg-amber-50/70 border border-amber-200/80 rounded-xl text-amber-900 text-xs italic">
                      <span className="font-bold not-italic text-amber-800">Ghi chú:</span> "{customer.note}"
                    </div>
                  )}
                </div>

                {/* Quick Contact Links */}
                <div className="pt-2 flex items-center gap-2">
                  {customer.phone && (
                    <a
                      href={`tel:${customer.phone}`}
                      className="flex-1 py-1.5 px-3 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 font-semibold text-xs transition-colors text-center flex items-center justify-center gap-1.5"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Gọi điện</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => onAdjustPoints(customer)}
                    className="flex-1 py-1.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs transition-colors text-center flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Cộng / Đổi điểm</span>
                  </button>
                </div>
              </div>

              {/* Loyalty & Tier Card (5 cols) */}
              <div className="md:col-span-5 bg-gradient-to-br from-slate-900 to-slate-800 text-white p-5 rounded-2xl border border-slate-700 shadow-md flex flex-col justify-between space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                      Thẻ Tích Điểm Thành Viên
                    </span>
                    <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${tierInfo.badgeBg}`}>
                      Hạng {tierInfo.tier}
                    </span>
                  </div>
                  <Award className="w-8 h-8 text-amber-400" />
                </div>

                <div>
                  <p className="text-3xl font-extrabold tracking-tight font-mono text-amber-300">
                    {points.toLocaleString('vi-VN')}{' '}
                    <span className="text-xs font-semibold text-slate-300">pts</span>
                  </p>

                  {/* Progress Bar */}
                  {tierInfo.nextTierPoints ? (
                    <div className="mt-2 space-y-1">
                      <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-amber-400 to-yellow-300 rounded-full transition-all duration-300"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                      <p className="text-[10px] text-slate-400">
                        Cần thêm <span className="font-bold text-amber-300">{pointsToNext} pts</span> để lên hạng tiếp theo.
                      </p>
                    </div>
                  ) : (
                    <p className="text-[10px] text-amber-300 mt-1 font-semibold">
                      ★ Đã đạt hạng Bạch Kim cao nhất!
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-700/80 grid grid-cols-3 gap-1 text-center text-xs">
                  <div>
                    <span className="text-slate-400 text-[10px] block">Đơn hàng</span>
                    <span className="font-bold text-white font-mono">{customerOrders.length} đơn</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">Đặt bàn</span>
                    <span className="font-bold text-amber-300 font-mono">{combinedReservations.length} lịch</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">Chi tiêu</span>
                    <span className="font-bold text-emerald-400 font-mono text-[11px] truncate block">
                      {totalSpent.toLocaleString('vi-VN')}đ
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-1.5 flex items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('points')}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  activeTab === 'points'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>Nhật ký điểm ({transactions.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  activeTab === 'orders'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Đơn ăn uống ({customerOrders.length})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('invoices');
                  loadCustomerInvoices();
                }}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  activeTab === 'invoices'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>Hóa đơn ({apiInvoices.length})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('reservations');
                  loadCustomerReservations();
                }}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  activeTab === 'reservations'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Lịch đặt bàn ({combinedReservations.length})</span>
              </button>
            </div>

            {/* Tab 1: Points Transactions */}
            {activeTab === 'points' && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <h5 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-amber-500" />
                    <span>Nhật ký giao dịch điểm thưởng</span>
                  </h5>

                  <button
                    type="button"
                    onClick={() => onAdjustPoints(customer)}
                    className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Cộng/Đổi điểm</span>
                  </button>
                </div>

                {transactions.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs">
                    Chưa có lịch sử giao dịch điểm thưởng nào.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
                    {transactions.map((tx) => (
                      <div key={tx.id} className="p-3.5 hover:bg-slate-50 flex items-center justify-between text-xs transition-colors">
                        <div className="space-y-0.5">
                          <p className="font-semibold text-slate-800">{tx.reason}</p>
                          <p className="text-[10px] text-slate-400 font-mono">
                            {formatDateTime(tx.createdAt)} • Mã giao dịch #{tx.id}
                          </p>
                        </div>

                        <span
                          className={`font-mono font-bold text-sm shrink-0 px-2.5 py-1 rounded-lg ${
                            tx.pointsDelta >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {tx.pointsDelta >= 0 ? `+${tx.pointsDelta}` : tx.pointsDelta} pts
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab 2: Orders */}
            {activeTab === 'orders' && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                <div className="p-4 bg-slate-50 border-b border-slate-200">
                  <h5 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <ShoppingBag className="w-4 h-4 text-blue-600" />
                    <span>Danh sách đơn hàng ăn uống</span>
                  </h5>
                </div>

                {customerOrders.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs">
                    Chưa tìm thấy đơn gọi món nào khớp với khách hàng này.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
                    {customerOrders.map((o) => {
                      const restaurant = restaurants.find((res) => res.id === o.restaurantId);
                      return (
                        <div key={o.id} className="p-3.5 hover:bg-slate-50 flex items-center justify-between text-xs transition-colors">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900 font-mono">Đơn #{o.id}</span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                  o.status === 'COMPLETED'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : o.status === 'PENDING'
                                    ? 'bg-blue-50 text-blue-700'
                                    : o.status === 'WAITING'
                                    ? 'bg-amber-50 text-amber-700'
                                    : 'bg-rose-50 text-rose-700'
                                }`}
                              >
                                {o.status}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {restaurant?.name || `Cơ sở #${o.restaurantId}`} • {formatDateTime(o.createdAt)}
                            </p>
                          </div>

                          <div className="text-right">
                            <span className="font-bold font-mono text-sm text-slate-900 block">
                              {(o.totalPrice || 0).toLocaleString('vi-VN')}đ
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Tab: Invoice History (payment-api.md GET /payment/api/invoice/customer/{customerPhone}) */}
            {activeTab === 'invoices' && (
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
                                {inv.method === 'DIRECT' ? 'Tiền mặt' : 'Chuyển khoản QR'}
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
            )}

            {/* Tab 3: Reservations History (GET /reservation/api/reservation/customer/{customerPhone}) */}
            {activeTab === 'reservations' && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden space-y-0">
                {/* Header Banner for Customer Reservation History API */}
                <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-blue-600" />
                      <h5 className="text-xs font-bold text-slate-900">
                        Lịch Sử Đặt Bàn Của Khách Hàng
                      </h5>
                      <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-bold font-mono">
                        {combinedReservations.length} lịch
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 font-mono">
                      API: GET /reservation/api/reservation/customer/{customer.phone || 'N/A'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isLoadingReservations}
                      onClick={loadCustomerReservations}
                      title="Tải lại lịch sử đặt bàn từ API"
                      className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold text-xs rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isLoadingReservations ? 'animate-spin text-blue-600' : ''}`} />
                      <span>{isLoadingReservations ? 'Đang tải API...' : 'Tải lại'}</span>
                    </button>
                  </div>
                </div>

                {/* Status Filter Bar */}
                <div className="px-4 py-2 bg-slate-100/60 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto text-xs">
                  <span className="text-[11px] font-bold text-slate-500 mr-1 shrink-0">Lọc trạng thái:</span>
                  {(
                    [
                      { key: 'ALL', label: 'Tất cả', count: combinedReservations.length },
                      {
                        key: 'CONFIRMED',
                        label: 'Đã xác nhận',
                        count: combinedReservations.filter((r) => r.status === 'CONFIRMED').length,
                      },
                      {
                        key: 'CHECKED_IN',
                        label: 'Đã nhận bàn',
                        count: combinedReservations.filter((r) => r.status === 'CHECKED_IN').length,
                      },
                      {
                        key: 'CANCELLED',
                        label: 'Đã hủy',
                        count: combinedReservations.filter((r) => r.status === 'CANCELLED').length,
                      },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setReservationFilterStatus(item.key)}
                      className={`px-2.5 py-1 rounded-lg font-semibold text-[11px] transition-all cursor-pointer whitespace-nowrap flex items-center gap-1 ${
                        reservationFilterStatus === item.key
                          ? 'bg-slate-900 text-white shadow-2xs'
                          : 'bg-white text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <span>{item.label}</span>
                      <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                        reservationFilterStatus === item.key ? 'bg-slate-700 text-slate-200' : 'bg-slate-100 text-slate-500'
                      }`}>
                        {item.count}
                      </span>
                    </button>
                  ))}
                </div>

                {/* API Error Alert if any */}
                {reservationError && (
                  <div className="p-3 mx-4 mt-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>{reservationError}</span>
                    </div>
                    <button
                      type="button"
                      onClick={loadCustomerReservations}
                      className="px-2 py-1 bg-rose-100 hover:bg-rose-200 text-rose-900 font-bold rounded-lg text-[10px]"
                    >
                      Thử lại
                    </button>
                  </div>
                )}

                {/* Reservation List Body */}
                {isLoadingReservations && combinedReservations.length === 0 ? (
                  <div className="p-10 text-center text-slate-400 text-xs">
                    <Loader2 className="w-6 h-6 animate-spin text-blue-600 mx-auto mb-2" />
                    <p className="font-semibold text-slate-700">Đang truy vấn API đặt bàn cho SĐT: {customer.phone}...</p>
                  </div>
                ) : filteredCustomerReservations.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs space-y-2">
                    <Calendar className="w-8 h-8 text-slate-300 mx-auto" />
                    <p className="font-semibold text-slate-600">
                      {reservationFilterStatus === 'ALL'
                        ? 'Khách hàng chưa có lịch đặt bàn trước nào.'
                        : `Không tìm thấy lịch đặt bàn ở trạng thái "${reservationFilterStatus}".`}
                    </p>
                    <p className="text-[11px] text-slate-400 font-mono">
                      SĐT tra cứu: {customer.phone || 'Chưa cập nhật'}
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto p-2 space-y-2">
                    {filteredCustomerReservations.map((r) => {
                      const restaurant = restaurants.find((res) => res.id === r.restaurantId);
                      const isItemLoading = actionReservationId === r.id;

                      return (
                        <div
                          key={r.id}
                          className="p-3.5 bg-white hover:bg-slate-50/80 rounded-xl border border-slate-200/80 shadow-2xs transition-all space-y-2.5"
                        >
                          {/* Item Top Row */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-slate-900 text-xs">
                                Đặt bàn #{r.id}
                              </span>

                              {r.status === 'CONFIRMED' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                                  <Clock className="w-3 h-3 text-amber-600" />
                                  <span>ĐÃ XÁC NHẬN</span>
                                </span>
                              )}
                              {r.status === 'CHECKED_IN' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  <span>ĐÃ NHẬN BÀN</span>
                                </span>
                              )}
                              {r.status === 'CANCELLED' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 text-rose-800 border border-rose-200 text-[10px] font-bold">
                                  <XCircle className="w-3 h-3 text-rose-600" />
                                  <span>ĐÃ HỦY</span>
                                </span>
                              )}
                            </div>

                            <span className="font-mono font-bold text-blue-700 text-xs flex items-center gap-1 bg-blue-50 px-2.5 py-0.5 rounded-md">
                              <Clock className="w-3 h-3 text-blue-600" />
                              <span>{formatDateTime(r.checkin)}</span>
                            </span>
                          </div>

                          {/* Item Details Grid */}
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-slate-600 bg-slate-50/60 p-2.5 rounded-lg border border-slate-100">
                            <div className="flex items-center gap-1.5 truncate">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="truncate">
                                {restaurant?.name || `Cơ sở #${r.restaurantId}`}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <UsersIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>{r.numberOfGuests} khách</span>
                            </div>

                            <div className="col-span-2 sm:col-span-1 flex items-center gap-1.5 font-mono">
                              <span className="text-slate-400">Vị trí:</span>
                              <span className="font-bold text-slate-800">
                                {r.tableId ? `Bàn #${r.tableId}` : 'Chưa xếp bàn'}
                              </span>
                            </div>
                          </div>

                          {/* Note if available */}
                          {r.note && (
                            <p className="text-[11px] text-slate-500 italic px-1 bg-amber-50/50 p-1.5 rounded-md border border-amber-100">
                              <span className="font-semibold text-amber-800 not-italic">Ghi chú:</span> "{r.note}"
                            </p>
                          )}

                          {/* Actions */}
                          <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100">
                            <button
                              type="button"
                              onClick={() => setSelectedReservationDetail(r)}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] transition-colors flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Chi tiết</span>
                            </button>

                            {r.status === 'CONFIRMED' && (
                              <>
                                <button
                                  type="button"
                                  disabled={isItemLoading}
                                  onClick={(e) => handleCheckinReservation(r.id, e)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px] transition-colors flex items-center gap-1 cursor-pointer shadow-2xs disabled:opacity-50"
                                >
                                  {isItemLoading ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <CheckCircle2 className="w-3 h-3" />
                                  )}
                                  <span>Nhận bàn</span>
                                </button>

                                <button
                                  type="button"
                                  disabled={isItemLoading}
                                  onClick={(e) => handleCancelReservation(r.id, e)}
                                  className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold text-[11px] transition-colors flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                >
                                  {isItemLoading ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <XCircle className="w-3 h-3" />
                                  )}
                                  <span>Hủy đặt</span>
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-3 bg-white border-t border-slate-200 flex items-center justify-between shrink-0">
            <p className="text-[11px] text-slate-400">
              Kết nối API Backend Customer & Reservation Service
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

      {/* Reservation Detail Modal when clicked */}
      {selectedReservationDetail && (
        <ReservationDetailModal
          reservation={selectedReservationDetail}
          isOpen={!!selectedReservationDetail}
          onClose={() => setSelectedReservationDetail(null)}
        />
      )}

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
