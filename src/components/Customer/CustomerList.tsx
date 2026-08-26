import React, { useState, useMemo, useEffect } from 'react';
import {
  Users,
  Search,
  ChevronRight,
  RefreshCw,
  Edit,
  Trash2,
  Sparkles,
  TrendingUp,
  UserCheck,
  ShieldAlert,
  ArrowUpDown,
  Lock,
  Unlock,
  Loader2,
  AlertCircle,
  Receipt,
  Phone,
} from 'lucide-react';
import { useCustomer } from '../../context/CustomerContext';
import { useOrder } from '../../context/OrderContext';
import type { Customer, CustomerStatus } from '../../types/customer';
import { CreateCustomerModal } from './CreateCustomerModal';
import { CustomerDetailModal } from './CustomerDetailModal';

export const CustomerList: React.FC = () => {
  const {
    customers,
    isLoading,
    error,
    refreshCustomers,
    deleteCustomer,
    blockCustomer,
    unblockCustomer,
  } = useCustomer();

  useEffect(() => {
    refreshCustomers();
  }, [refreshCustomers]);

  const { orders } = useOrder();

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<CustomerStatus | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<'SPENDING' | 'NAME' | 'NEWEST'>('NEWEST');

  // Loading state for single row actions
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

  // Modals State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  const [selectedDetailCustomer, setSelectedDetailCustomer] = useState<Customer | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Helper map for spending calculation
  const customerMetricsMap = useMemo(() => {
    const map = new Map<number, { totalSpent: number }>();

    customers.forEach((c) => {
      const cleanPhone = c.phone ? c.phone.replace(/\s+/g, '') : '';
      const matchedOrders = orders.filter(
        (o) =>
          (cleanPhone && o.customerPhone && o.customerPhone.replace(/\s+/g, '') === cleanPhone) ||
          (o.customerName && c.fullName && o.customerName.toLowerCase().includes(c.fullName.toLowerCase()))
      );

      const spent = matchedOrders
        .filter((o) => o.status !== 'CANCELED')
        .reduce((sum, o) => sum + (o.totalPrice || 0), 0);

      map.set(c.id, {
        totalSpent: spent,
      });
    });

    return map;
  }, [customers, orders]);

  // Filtered & Sorted Customer List
  const filteredCustomers = useMemo(() => {
    return customers
      .filter((c) => {
        // Status filter
        if (selectedStatus !== 'ALL' && c.status !== selectedStatus) {
          return false;
        }

        // Search query
        if (searchQuery.trim()) {
          const query = searchQuery.toLowerCase().trim();
          const matchName = c.fullName ? c.fullName.toLowerCase().includes(query) : false;
          const matchPhone = c.phone ? c.phone.toLowerCase().includes(query) : false;
          const matchEmail = c.email ? c.email.toLowerCase().includes(query) : false;
          const matchId = c.id.toString().includes(query);

          if (!matchName && !matchPhone && !matchEmail && !matchId) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        const metricsA = customerMetricsMap.get(a.id)?.totalSpent || 0;
        const metricsB = customerMetricsMap.get(b.id)?.totalSpent || 0;

        if (sortBy === 'SPENDING') {
          return metricsB - metricsA;
        }
        if (sortBy === 'NAME') {
          return (a.fullName || '').localeCompare(b.fullName || '', 'vi');
        }
        if (sortBy === 'NEWEST') {
          return b.id - a.id;
        }
        return 0;
      });
  }, [customers, selectedStatus, searchQuery, sortBy, customerMetricsMap]);

  // High-level Stats Metrics
  const totalCustomersCount = customers.length;
  const vipCount = customers.filter((c) => c.status === 'VIP').length;
  const activeCount = customers.filter((c) => c.status === 'ACTIVE').length;
  const blockedCount = customers.filter((c) => c.status === 'BLOCKED').length;
  const totalRevenueContributed = Array.from(customerMetricsMap.values()).reduce(
    (sum, item) => sum + item.totalSpent,
    0
  );

  const handleOpenDetail = (customer: Customer, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSelectedDetailCustomer(customer);
    setIsDetailModalOpen(true);
  };

  const handleOpenEdit = (customer: Customer, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditingCustomer(customer);
    setIsCreateModalOpen(true);
  };

  const handleDelete = async (customer: Customer, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm(`Xác nhận xóa khách hàng "${customer.fullName}" (ID: #${customer.id}) qua API?`)) {
      setActionLoadingId(customer.id);
      try {
        await deleteCustomer(customer.id);
      } catch (err: any) {
        alert(err?.message || 'Có lỗi khi xóa khách hàng');
      } finally {
        setActionLoadingId(null);
      }
    }
  };

  const handleToggleBlock = async (customer: Customer, e: React.MouseEvent) => {
    e.stopPropagation();
    setActionLoadingId(customer.id);
    try {
      if (customer.status === 'BLOCKED') {
        await unblockCustomer(customer.id);
      } else {
        await blockCustomer(customer.id);
      }
    } catch (err: any) {
      alert(err?.message || 'Có lỗi khi thay đổi trạng thái khóa của khách hàng');
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Top Banner Header */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
            <Users className="w-3.5 h-3.5" />
            <span>Quản Lý Khách Hàng (Customer API)</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <span>Quản Lý Khách Hàng</span>
            <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-mono font-medium">
              /customer/api/customer
            </span>
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl">
            Tương tác trực tiếp với API Customer backend: Cập nhật, Khóa / Mở khóa (Block/Unblock), Xóa và Tra cứu thông tin.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => refreshCustomers()}
            title="Tải lại danh sách từ API máy chủ"
            className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5 text-xs font-semibold"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-blue-600' : ''}`} />
            <span className="hidden sm:inline">Làm Mới</span>
          </button>
        </div>
      </div>

      {/* Error Banner if API connection fails */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start justify-between gap-3 text-rose-800 text-xs">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-rose-900">Không thể đồng bộ danh sách khách hàng từ Backend</p>
              <p className="text-rose-700 mt-0.5">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => refreshCustomers()}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shrink-0 transition-colors cursor-pointer"
          >
            Thử Lại
          </button>
        </div>
      )}

      {/* Overview Stats Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
          <p className="text-[11px] text-slate-400 mt-1">Dữ liệu thực từ Customer Service</p>
        </div>

        {/* Active & Blocked */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/30 to-white shadow-2xs hover:border-amber-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">
              Hoạt Động / Bị Khóa
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-amber-900 tracking-tight">
              {vipCount > 0 ? `${vipCount} VIP` : `${activeCount} Active`}
            </span>
            <span className="text-xs font-medium text-amber-700">
              {vipCount > 0 ? `• ${activeCount} Active` : `• ${blockedCount} Khóa`}
            </span>
          </div>
          <p className="text-[11px] text-amber-700/80 mt-1">Hỗ trợ API Block & Unblock</p>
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
          <p className="text-[11px] text-emerald-700/80 mt-1">Tổng chi tiêu theo hóa đơn</p>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
          {/* Search Box */}
          <div className="lg:col-span-5 relative">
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
          <div className="lg:col-span-4 flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200/80 overflow-x-auto">
            {[
              { id: 'ALL', label: 'Tất cả' },
              { id: 'ACTIVE', label: 'ACTIVE' },
              { id: 'BLOCKED', label: 'BLOCKED' },
              { id: 'INACTIVE', label: 'INACTIVE' },
              { id: 'VIP', label: 'VIP' },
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

          {/* Sort Selection Dropdown */}
          <div className="lg:col-span-3 flex items-center gap-1.5">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full py-2 px-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
            >
              <option value="NEWEST">Mới nhất (ID)</option>
              <option value="SPENDING">Chi tiêu nhiều nhất</option>
              <option value="NAME">Tên A-Z</option>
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
                <th className="py-3 px-4">Trạng Thái (status)</th>
                <th className="py-3 px-4 text-center">Hóa Đơn</th>
                <th className="py-3 px-4 text-right">Tổng Chi Tiêu</th>
                <th className="py-3 px-4 text-right">Thao Tác API</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 text-xs">
              {isLoading && filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                      <p className="font-semibold text-slate-700">Đang tải danh sách khách hàng từ máy chủ...</p>
                    </div>
                  </td>
                </tr>
              ) : filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    <div className="max-w-xs mx-auto space-y-2">
                      <Users className="w-8 h-8 text-slate-300 mx-auto" />
                      <p className="font-semibold text-slate-600">Chưa có khách hàng nào</p>
                      <p className="text-[11px] text-slate-400">
                        {error ? 'Không thể kết nối đến máy chủ.' : 'Chưa có dữ liệu khách hàng.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => {
                  const metrics = customerMetricsMap.get(customer.id) || {
                    totalSpent: 0,
                  };
                  const isActionLoading = actionLoadingId === customer.id;
                  const isBlocked = customer.status === 'BLOCKED';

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
                            {customer.fullName ? customer.fullName.charAt(0).toUpperCase() : 'K'}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="font-bold text-slate-900 truncate group-hover:text-blue-600 transition-colors">
                                {customer.fullName}
                              </p>
                              <span className="text-[10px] text-slate-400 font-mono">#{customer.id}</span>
                            </div>
                            <p className="text-[11px] text-slate-500 flex items-center gap-2 font-mono">
                              <span className="flex items-center gap-1">
                                <Phone className="w-3 h-3 text-slate-400" />
                                <span>{customer.phone || 'Chưa có SĐT'}</span>
                              </span>
                              {customer.email && (
                                <span className="hidden sm:inline-flex items-center gap-1 text-slate-400 truncate max-w-[150px]">
                                  • {customer.email}
                                </span>
                              )}
                            </p>
                          </div>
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

                      {/* Invoice Link */}
                      <td className="py-3.5 px-4 text-center">
                        <span
                          onClick={(e) => handleOpenDetail(customer, e)}
                          title="Xem lịch sử hóa đơn"
                          className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-[11px] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          <span>Hóa đơn</span>
                        </span>
                      </td>

                      {/* Total Spent */}
                      <td className="py-3.5 px-4 text-right">
                        <span className="font-bold text-slate-900 font-mono text-sm">
                          {(metrics.totalSpent || 0).toLocaleString('vi-VN')}đ
                        </span>
                      </td>

                      {/* Action buttons */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Block / Unblock Toggle */}
                          <button
                            type="button"
                            disabled={isActionLoading}
                            onClick={(e) => handleToggleBlock(customer, e)}
                            title={isBlocked ? 'Mở khóa khách hàng (Unblock)' : 'Khóa khách hàng (Block)'}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-50 ${
                              isBlocked
                                ? 'bg-rose-100 text-rose-700 hover:bg-emerald-100 hover:text-emerald-700'
                                : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                            }`}
                          >
                            {isActionLoading ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : isBlocked ? (
                              <Unlock className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <Lock className="w-4 h-4" />
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={isActionLoading}
                            onClick={(e) => handleOpenEdit(customer, e)}
                            title="Sửa thông tin (PUT /customer/api/customer/{id})"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <Edit className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            disabled={isActionLoading}
                            onClick={(e) => handleDelete(customer, e)}
                            title="Xóa khách hàng (DELETE /customer/api/customer/{id})"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-50"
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
      />
    </div>
  );
};

