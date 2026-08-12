import React, { useState, useMemo } from 'react';
import {
  Users,
  Search,
  Plus,
  Phone,
  Award,
  ChevronRight,
  RefreshCw,
  Edit,
  Trash2,
  ShoppingBag,
  Calendar,
  Sparkles,
  TrendingUp,
  UserCheck,
  ShieldAlert,
  ArrowUpDown,
} from 'lucide-react';
import { useCustomer } from '../../context/CustomerContext';
import { useOrder } from '../../context/OrderContext';
import { useReservation } from '../../context/ReservationContext';
import type { Customer, CustomerStatus, MembershipTier } from '../../types/customer';
import { getMembershipTier } from '../../types/customer';
import { CreateCustomerModal } from './CreateCustomerModal';
import { CustomerDetailModal } from './CustomerDetailModal';
import { AdjustPointsModal } from './AdjustPointsModal';

export const CustomerList: React.FC = () => {
  const {
    customers,
    getLoyaltyPoints,
    resetToDefaultData,
    deleteCustomer,
  } = useCustomer();
  const { orders } = useOrder();
  const { reservations } = useReservation();

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<CustomerStatus | 'ALL'>('ALL');
  const [selectedTier, setSelectedTier] = useState<MembershipTier | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<'POINTS' | 'SPENDING' | 'NAME' | 'NEWEST'>('POINTS');

  // Modals State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  const [selectedDetailCustomer, setSelectedDetailCustomer] = useState<Customer | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const [pointsModalCustomer, setPointsModalCustomer] = useState<Customer | null>(null);
  const [isPointsModalOpen, setIsPointsModalOpen] = useState(false);

  // Helper map for spending & counts calculation
  const customerMetricsMap = useMemo(() => {
    const map = new Map<
      number,
      { totalSpent: number; totalOrders: number; totalReservations: number }
    >();

    customers.forEach((c) => {
      const cleanPhone = c.phone.replace(/\s+/g, '');
      const matchedOrders = orders.filter(
        (o) =>
          o.customerPhone.replace(/\s+/g, '') === cleanPhone ||
          o.customerName.toLowerCase().includes(c.fullName.toLowerCase())
      );
      const matchedReservations = reservations.filter(
        (r) =>
          r.customerPhone.replace(/\s+/g, '') === cleanPhone ||
          r.customerName.toLowerCase().includes(c.fullName.toLowerCase())
      );

      const spent = matchedOrders
        .filter((o) => o.status !== 'CANCELED')
        .reduce((sum, o) => sum + o.totalPrice, 0);

      map.set(c.id, {
        totalSpent: spent,
        totalOrders: matchedOrders.length,
        totalReservations: matchedReservations.length,
      });
    });

    return map;
  }, [customers, orders, reservations]);

  // Filtered & Sorted Customer List
  const filteredCustomers = useMemo(() => {
    return customers
      .filter((c) => {
        // Status filter
        if (selectedStatus !== 'ALL' && c.status !== selectedStatus) {
          return false;
        }

        const pts = getLoyaltyPoints(c.id);
        const tierInfo = getMembershipTier(pts);

        // Tier filter
        if (selectedTier !== 'ALL' && tierInfo.tier !== selectedTier) {
          return false;
        }

        // Search query
        if (searchQuery.trim()) {
          const query = searchQuery.toLowerCase().trim();
          const matchName = c.fullName.toLowerCase().includes(query);
          const matchPhone = c.phone.toLowerCase().includes(query);
          const matchEmail = c.email?.toLowerCase().includes(query) || false;
          const matchId = c.id.toString().includes(query);

          if (!matchName && !matchPhone && !matchEmail && !matchId) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        const ptsA = getLoyaltyPoints(a.id);
        const ptsB = getLoyaltyPoints(b.id);
        const metricsA = customerMetricsMap.get(a.id)?.totalSpent || 0;
        const metricsB = customerMetricsMap.get(b.id)?.totalSpent || 0;

        if (sortBy === 'POINTS') {
          return ptsB - ptsA;
        }
        if (sortBy === 'SPENDING') {
          return metricsB - metricsA;
        }
        if (sortBy === 'NAME') {
          return a.fullName.localeCompare(b.fullName, 'vi');
        }
        if (sortBy === 'NEWEST') {
          return b.id - a.id;
        }
        return 0;
      });
  }, [
    customers,
    selectedStatus,
    selectedTier,
    searchQuery,
    sortBy,
    getLoyaltyPoints,
    customerMetricsMap,
  ]);

  // High-level Stats Metrics
  const totalCustomersCount = customers.length;
  const vipCount = customers.filter((c) => c.status === 'VIP').length;
  const activeCount = customers.filter((c) => c.status === 'ACTIVE').length;
  const totalPointsAccumulated = customers.reduce(
    (sum, c) => sum + getLoyaltyPoints(c.id),
    0
  );
  const totalRevenueContributed = Array.from(customerMetricsMap.values()).reduce(
    (sum, item) => sum + item.totalSpent,
    0
  );

  const handleOpenDetail = (customer: Customer) => {
    setSelectedDetailCustomer(customer);
    setIsDetailModalOpen(true);
  };

  const handleOpenEdit = (customer: Customer, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditingCustomer(customer);
    setIsCreateModalOpen(true);
  };

  const handleOpenAdjustPoints = (customer: Customer, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setPointsModalCustomer(customer);
    setIsPointsModalOpen(true);
  };

  const handleDelete = (customer: Customer, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm(`Xác nhận xóa khách hàng "${customer.fullName}"?`)) {
      deleteCustomer(customer.id);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Top Banner Header */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
            <Users className="w-3.5 h-3.5" />
            <span>Phân hệ Con người & Đối tác</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <span>Quản Lý Khách Hàng & Thành Viên</span>
            <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-mono font-medium">
              CustomerEntity • LoyaltyPointEntity
            </span>
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl">
            Lưu trữ thông tin khách hàng, tích điểm thưởng loyalty, phân hạng thành viên (Đồng, Bạc, Vàng, Bạch Kim) và theo dõi lịch sử tiêu dùng.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={resetToDefaultData}
            title="Khôi phục dữ liệu mẫu"
            className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingCustomer(null);
              setIsCreateModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-all shadow-sm shadow-blue-500/20 active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm Khách Hàng Mới</span>
          </button>
        </div>
      </div>

      {/* Overview Stats Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Customers */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Tổng Khách Hàng
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 tracking-tight">
              {totalCustomersCount}
            </span>
            <span className="text-xs font-medium text-slate-500">khách hàng</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Đã lưu hồ sơ trong hệ thống</p>
        </div>

        {/* VIP & Active */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/30 to-white shadow-2xs hover:border-amber-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">
              Khách VIP & Hoạt Động
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-amber-900 tracking-tight">{vipCount} VIP</span>
            <span className="text-xs font-medium text-amber-700">• {activeCount} Active</span>
          </div>
          <p className="text-[11px] text-amber-700/80 mt-1">Khách thường xuyên quay lại</p>
        </div>

        {/* Total Loyalty Points */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/30 to-white shadow-2xs hover:border-indigo-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-indigo-800 uppercase tracking-wider">
              Điểm Thưởng Phát Hành
            </span>
            <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-indigo-900 tracking-tight font-mono">
              {totalPointsAccumulated.toLocaleString('vi-VN')}
            </span>
            <span className="text-xs font-medium text-indigo-700">pts</span>
          </div>
          <p className="text-[11px] text-indigo-700/80 mt-1">LoyaltyPointEntity lưu hành</p>
        </div>

        {/* Total Revenue Contributed */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/30 to-white shadow-2xs hover:border-emerald-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
              Doanh Thu Đóng Góp
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-bold text-emerald-900 tracking-tight font-mono">
              {totalRevenueContributed.toLocaleString('vi-VN')}
            </span>
            <span className="text-xs font-medium text-emerald-700">đ</span>
          </div>
          <p className="text-[11px] text-emerald-700/80 mt-1">Từ các đơn hàng đã thanh toán</p>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
          {/* Search Box */}
          <div className="lg:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm theo tên, SĐT, Email, ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all"
            />
          </div>

          {/* Status Tabs */}
          <div className="lg:col-span-3 flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200/80 overflow-x-auto">
            {[
              { id: 'ALL', label: 'Tất cả trạng thái' },
              { id: 'ACTIVE', label: 'Active' },
              { id: 'VIP', label: 'VIP' },
              { id: 'INACTIVE', label: 'Ngưng' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setSelectedStatus(st.id as CustomerStatus | 'ALL')}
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

          {/* Membership Tier Tabs */}
          <div className="lg:col-span-3 flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200/80 overflow-x-auto">
            {[
              { id: 'ALL', label: 'Mọi hạng' },
              { id: 'Bạch Kim', label: 'Bạch Kim' },
              { id: 'Vàng', label: 'Vàng' },
              { id: 'Bạc', label: 'Bạc' },
              { id: 'Đồng', label: 'Đồng' },
            ].map((tr) => (
              <button
                key={tr.id}
                type="button"
                onClick={() => setSelectedTier(tr.id as MembershipTier | 'ALL')}
                className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-medium text-center transition-all whitespace-nowrap cursor-pointer ${
                  selectedTier === tr.id
                    ? 'bg-white text-slate-900 font-bold shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tr.label}
              </button>
            ))}
          </div>

          {/* Sort Selection Dropdown */}
          <div className="lg:col-span-2 flex items-center gap-1.5">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full py-2 px-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
            >
              <option value="POINTS">Điểm cao nhất</option>
              <option value="SPENDING">Chi tiêu nhiều nhất</option>
              <option value="NAME">Tên A-Z</option>
              <option value="NEWEST">Mới nhất</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Customers Data Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Khách Hàng (CustomerEntity)</th>
                <th className="py-3 px-4">Thành Viên & Điểm Thưởng</th>
                <th className="py-3 px-4">Trạng Thái</th>
                <th className="py-3 px-4 text-center">Đơn Đặt / Đặt Bàn</th>
                <th className="py-3 px-4 text-right">Tổng Chi Tiêu</th>
                <th className="py-3 px-4 text-right">Thao Tác</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <div className="max-w-xs mx-auto space-y-2">
                      <Users className="w-8 h-8 text-slate-300 mx-auto" />
                      <p className="font-semibold text-slate-600">Không tìm thấy khách hàng nào</p>
                      <p className="text-[11px] text-slate-400">Thử điều chỉnh từ khóa hoặc bộ lọc tìm kiếm.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => {
                  const points = getLoyaltyPoints(customer.id);
                  const tierInfo = getMembershipTier(points);
                  const metrics = customerMetricsMap.get(customer.id) || {
                    totalSpent: 0,
                    totalOrders: 0,
                    totalReservations: 0,
                  };

                  return (
                    <tr
                      key={customer.id}
                      onClick={() => handleOpenDetail(customer)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                    >
                      {/* Customer Info */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 font-bold flex items-center justify-center shrink-0 border border-blue-100 shadow-2xs">
                            {customer.fullName.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate group-hover:text-blue-600 transition-colors">
                              {customer.fullName}
                            </p>
                            <p className="text-[11px] text-slate-500 flex items-center gap-2 font-mono">
                              <span className="flex items-center gap-1">
                                <Phone className="w-3 h-3 text-slate-400" />
                                <span>{customer.phone}</span>
                              </span>
                              {customer.email && (
                                <span className="hidden sm:inline-flex items-center gap-1 text-slate-400">
                                  • {customer.email}
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Loyalty Tier & Points */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${tierInfo.badgeBg}`}
                            >
                              Hạng {tierInfo.tier}
                            </span>
                            <span className="font-mono font-bold text-slate-900 text-xs">
                              {points.toLocaleString('vi-VN')} <span className="text-[10px] font-medium text-slate-400">pts</span>
                            </span>
                          </div>
                          {tierInfo.nextTierPoints && (
                            <p className="text-[10px] text-slate-400">
                              Cần thêm {tierInfo.nextTierPoints - points} pts lên hạng
                            </p>
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        {customer.status === 'VIP' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
                            <Sparkles className="w-3 h-3 text-amber-600" />
                            <span>VIP</span>
                          </span>
                        )}
                        {customer.status === 'ACTIVE' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
                            <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                            <span>ACTIVE</span>
                          </span>
                        )}
                        {customer.status === 'INACTIVE' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-[11px] font-medium">
                            <span>INACTIVE</span>
                          </span>
                        )}
                        {customer.status === 'BLOCKED' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-semibold">
                            <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                            <span>BLOCKED</span>
                          </span>
                        )}
                      </td>

                      {/* Order & Reservation Counts */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="inline-flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 font-bold text-[11px] flex items-center gap-1">
                            <ShoppingBag className="w-3 h-3" />
                            <span>{metrics.totalOrders} đơn</span>
                          </span>
                          <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 font-bold text-[11px] flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            <span>{metrics.totalReservations} lịch</span>
                          </span>
                        </div>
                      </td>

                      {/* Total Spent */}
                      <td className="py-3.5 px-4 text-right">
                        <span className="font-bold text-slate-900 font-mono text-sm">
                          {metrics.totalSpent.toLocaleString('vi-VN')}đ
                        </span>
                      </td>

                      {/* Action buttons */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => handleOpenAdjustPoints(customer, e)}
                            title="Tích / Đổi điểm"
                            className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-semibold text-[11px] transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
                          >
                            <Award className="w-3 h-3" />
                            <span>Cộng/Đổi</span>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => handleOpenEdit(customer, e)}
                            title="Sửa thông tin"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                          >
                            <Edit className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => handleDelete(customer, e)}
                            title="Xóa khách hàng"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenDetail(customer);
                            }}
                            title="Xem chi tiết"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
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

      {/* Modals */}
      <CreateCustomerModal
        isOpen={isCreateModalOpen}
        onClose={() => {
          setIsCreateModalOpen(false);
          setEditingCustomer(null);
        }}
        customerToEdit={editingCustomer}
      />

      <CustomerDetailModal
        customer={selectedDetailCustomer}
        isOpen={isDetailModalOpen}
        onClose={() => {
          setIsDetailModalOpen(false);
          setSelectedDetailCustomer(null);
        }}
        onEdit={(customer) => {
          setIsDetailModalOpen(false);
          setEditingCustomer(customer);
          setIsCreateModalOpen(true);
        }}
        onAdjustPoints={(customer) => {
          setIsDetailModalOpen(false);
          setPointsModalCustomer(customer);
          setIsPointsModalOpen(true);
        }}
      />

      <AdjustPointsModal
        isOpen={isPointsModalOpen}
        onClose={() => {
          setIsPointsModalOpen(false);
          setPointsModalCustomer(null);
        }}
        customer={pointsModalCustomer}
      />
    </div>
  );
};
