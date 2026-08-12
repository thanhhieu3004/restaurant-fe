import React, { useState } from 'react';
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
} from 'lucide-react';
import { useCustomer } from '../../context/CustomerContext';
import { useOrder } from '../../context/OrderContext';
import { useReservation } from '../../context/ReservationContext';
import { useRestaurant } from '../../context/RestaurantContext';
import type { Customer } from '../../types/customer';
import { getMembershipTier } from '../../types/customer';

interface CustomerDetailModalProps {
  customer: Customer | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (customer: Customer) => void;
  onAdjustPoints: (customer: Customer) => void;
}

export const CustomerDetailModal: React.FC<CustomerDetailModalProps> = ({
  customer,
  isOpen,
  onClose,
  onEdit,
  onAdjustPoints,
}) => {
  const { getLoyaltyPoints, getTransactions, deleteCustomer } = useCustomer();
  const { orders } = useOrder();
  const { reservations } = useReservation();
  const { restaurants } = useRestaurant();

  const [activeTab, setActiveTab] = useState<'points' | 'orders' | 'reservations'>('points');

  if (!isOpen || !customer) return null;

  const points = getLoyaltyPoints(customer.id);
  const tierInfo = getMembershipTier(points);
  const transactions = getTransactions(customer.id);

  // Normalize phone for comparison (remove spaces, etc.)
  const cleanCustomerPhone = customer.phone.replace(/\s+/g, '');

  // Filter Orders for this customer
  const customerOrders = orders.filter(
    (o) =>
      o.customerPhone.replace(/\s+/g, '') === cleanCustomerPhone ||
      o.customerName.toLowerCase().includes(customer.fullName.toLowerCase())
  );

  // Filter Reservations for this customer
  const customerReservations = reservations.filter(
    (r) =>
      r.customerPhone.replace(/\s+/g, '') === cleanCustomerPhone ||
      r.customerName.toLowerCase().includes(customer.fullName.toLowerCase())
  );

  // Stats
  const totalSpent = customerOrders
    .filter((o) => o.status !== 'CANCELED')
    .reduce((sum, o) => sum + o.totalPrice, 0);

  const handleDelete = () => {
    if (window.confirm(`Xác nhận xóa thông tin khách hàng "${customer.fullName}"?`)) {
      deleteCustomer(customer.id);
      onClose();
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="fixed inset-0"
        onClick={onClose}
      />

      <div className="relative w-full max-w-3xl bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-10 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-lg shadow-inner">
              {customer.fullName.charAt(0).toUpperCase()}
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
                      : 'bg-slate-700 text-slate-300'
                  }`}
                >
                  {customer.status}
                </span>
              </div>
              <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5 font-mono">
                <Phone className="w-3 h-3 text-slate-400" />
                <span>{customer.phone}</span>
                <span className="text-slate-600">•</span>
                <span>ID: #{customer.id}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onEdit(customer)}
              title="Sửa thông tin khách hàng"
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <Edit className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleDelete}
              title="Xóa khách hàng"
              className="p-2 rounded-xl bg-slate-800 hover:bg-rose-600/80 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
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
                <span>Thông tin tài khoản</span>
              </h4>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 block text-[11px]">Email</span>
                  <span className="font-semibold text-slate-800 truncate block">
                    {customer.email || '—'}
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 block text-[11px]">Ngày tham gia</span>
                  <span className="font-semibold text-slate-800 block">
                    {formatDate(customer.createdAt)}
                  </span>
                </div>

                <div className="col-span-2">
                  <span className="text-slate-400 block text-[11px]">Địa chỉ</span>
                  <span className="font-semibold text-slate-800 block">
                    {customer.address || '—'}
                  </span>
                </div>

                {customer.note && (
                  <div className="col-span-2 p-2.5 bg-amber-50/70 border border-amber-200/80 rounded-xl text-amber-900 text-xs italic">
                    <span className="font-bold not-italic text-amber-800">Ghi chú:</span> "{customer.note}"
                  </div>
                )}
              </div>

              {/* Quick Contact Links */}
              <div className="pt-2 flex items-center gap-2">
                <a
                  href={`tel:${customer.phone}`}
                  className="flex-1 py-1.5 px-3 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 font-semibold text-xs transition-colors text-center flex items-center justify-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Gọi điện</span>
                </a>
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

              <div className="pt-2 border-t border-slate-700/80 grid grid-cols-2 gap-2 text-center text-xs">
                <div>
                  <span className="text-slate-400 text-[10px] block">Đơn đặt món</span>
                  <span className="font-bold text-white font-mono">{customerOrders.length} đơn</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] block">Tổng chi tiêu</span>
                  <span className="font-bold text-emerald-400 font-mono">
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
              <span>Lịch sử tích điểm ({transactions.length})</span>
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
              onClick={() => setActiveTab('reservations')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === 'reservations'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Đặt bàn trước ({customerReservations.length})</span>
            </button>
          </div>

          {/* Tab 1: Points Transactions */}
          {activeTab === 'points' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <h5 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-500" />
                  <span>Nhật ký giao dịch điểm thưởng (LoyaltyPointEntity)</span>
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
                          tx.pointsDelta >= 0
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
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
                  <span>Danh sách đơn hàng (OrderEntity)</span>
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
                            {o.totalPrice.toLocaleString('vi-VN')}đ
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Reservations */}
          {activeTab === 'reservations' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-200">
                <h5 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-blue-600" />
                  <span>Danh sách lịch đặt bàn (ReserveEntity)</span>
                </h5>
              </div>

              {customerReservations.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  Khách hàng chưa có lịch đặt bàn trước nào.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
                  {customerReservations.map((r) => {
                    const restaurant = restaurants.find((res) => res.id === r.restaurantId);
                    return (
                      <div key={r.id} className="p-3.5 hover:bg-slate-50 flex items-center justify-between text-xs transition-colors">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 font-mono">Đặt bàn #{r.id}</span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                r.status === 'CHECKED_IN'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : r.status === 'CONFIRMED'
                                  ? 'bg-amber-50 text-amber-700'
                                  : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {r.status}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {restaurant?.name || ''} • Bàn #{r.tableId} ({r.numberOfGuests} khách)
                          </p>
                          {r.note && <p className="text-[10px] text-slate-400 italic">"{r.note}"</p>}
                        </div>

                        <div className="text-right">
                          <span className="font-bold text-blue-700 font-mono block">
                            {formatDateTime(r.checkin)}
                          </span>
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
            Dữ liệu đồng bộ realtime với CustomerEntity & LoyaltyPointEntity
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
  );
};
