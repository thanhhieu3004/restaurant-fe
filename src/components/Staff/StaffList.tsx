import React, { useState, useEffect, useRef } from 'react';
import {
  Users,
  UserPlus,
  ShieldCheck,
  ChefHat,
  Utensils,
  KeyRound,
  Search,
  Server,
  RefreshCw,
  Trash2,
  Building2,
  Clock,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Wifi,
  Eye,
  Mail,
  Phone,
} from 'lucide-react';
import { useStaff } from '../../context/StaffContext';
import { useRestaurant } from '../../context/RestaurantContext';
import type { Staff, KeycloakRole } from '../../types/staff';
import { ROLE_META } from '../../types/staff';

import { CreateStaffModal } from './CreateStaffModal';
import { StaffDetailModal } from './StaffDetailModal';
import { KeycloakConfigModal } from './KeycloakConfigModal';
import { ResetPasswordModal } from './ResetPasswordModal';
import { RolePermissionsMatrixModal } from './RolePermissionsMatrixModal';

export const StaffList: React.FC = () => {
  const {
    staffs,
    isLoading,
    error,
    keycloakConfig,
    toggleStaffStatus,
    updateStaffRole,
    deleteStaff,
    resetToDefaultData,
    syncKeycloakUsers,
  } = useStaff();

  const { restaurants, refreshRestaurants } = useRestaurant();
  const hasInitializedRef = useRef(false);

  useEffect(() => {
    if (!hasInitializedRef.current) {
      hasInitializedRef.current = true;
      syncKeycloakUsers();
      if (restaurants.length === 0) {
        refreshRestaurants();
      }
    }
  }, [syncKeycloakUsers, refreshRestaurants, restaurants.length]);

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [isMatrixOpen, setIsMatrixOpen] = useState(false);
  const [selectedStaffForDetail, setSelectedStaffForDetail] = useState<Staff | null>(null);
  const [selectedStaffForResetPwd, setSelectedStaffForResetPwd] = useState<Staff | null>(null);

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [branchFilter, setBranchFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [isSyncing, setIsSyncing] = useState(false);

  // Filter calculation
  const filteredStaffs = staffs.filter((s) => {
    // Search query
    const matchSearch =
      s.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.phone.includes(searchQuery) ||
      s.id.toLowerCase().includes(searchQuery.toLowerCase());

    // Role filter
    const matchRole = roleFilter === 'ALL' || s.role === roleFilter;

    // Branch filter
    const matchBranch = branchFilter === 'ALL' || s.restaurantId === Number(branchFilter);

    // Status filter
    const matchStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'ACTIVE' && s.enabled) ||
      (statusFilter === 'DISABLED' && !s.enabled);

    return matchSearch && matchRole && matchBranch && matchStatus;
  });

  // Counters
  const totalStaff = staffs.length;
  const adminCount = staffs.filter((s) => s.role === 'ADMIN').length;
  const kitchenCount = staffs.filter((s) => s.role === 'KITCHEN').length;
  const waiterCount = staffs.filter((s) => s.role === 'WAITER').length;
  const activeCount = staffs.filter((s) => s.enabled).length;
  const disabledCount = staffs.filter((s) => !s.enabled).length;

  const handleManualSync = async () => {
    setIsSyncing(true);
    await syncKeycloakUsers();
    setIsSyncing(false);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto animate-fadeIn">
      {/* Top Banner & Module Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-bold">
            <KeyRound className="w-3.5 h-3.5" />
            <span>Keycloak IAM Integration ({keycloakConfig.realm})</span>
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            Quản lý Nhân sự & Phân quyền Keycloak
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            Hệ thống quản trị tài khoản tập trung SSO với Keycloak Backend. Phân quyền chuẩn 3 client roles:{' '}
            <strong className="text-purple-700">ADMIN</strong>,{' '}
            <strong className="text-amber-700">KITCHEN</strong> và{' '}
            <strong className="text-emerald-700">WAITER</strong>.
          </p>
        </div>

        {/* Header Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsMatrixOpen(true)}
            className="px-3.5 py-2.5 rounded-xl bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-800 font-bold text-xs transition-all flex items-center gap-2 cursor-pointer shadow-2xs"
          >
            <ShieldCheck className="w-4 h-4 text-purple-600" />
            <span>Bảng Phân Quyền Roles</span>
          </button>

          <button
            type="button"
            onClick={() => setIsConfigOpen(true)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 font-bold text-xs transition-all flex items-center gap-2 cursor-pointer"
          >
            <Server className="w-4 h-4 text-blue-600" />
            <span>Cấu hình Keycloak</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-all flex items-center gap-2 shadow-md shadow-blue-500/20 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Thêm Nhân Viên Keycloak</span>
          </button>
        </div>
      </div>

      {/* Metrics Cards Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {/* Total */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">Tổng nhân sự</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-black text-slate-900 tracking-tight">{totalStaff}</p>
          <p className="text-[11px] text-slate-400">
            {activeCount} active / {disabledCount} locked
          </p>
        </div>

        {/* ADMIN */}
        <div
          onClick={() => setRoleFilter(roleFilter === 'ADMIN' ? 'ALL' : 'ADMIN')}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            roleFilter === 'ADMIN'
              ? 'bg-purple-50/80 border-purple-300 shadow-sm'
              : 'bg-white border-slate-200/90 hover:border-purple-200'
          }`}
        >
          <div className="flex items-center justify-between text-purple-700">
            <span className="text-[11px] font-bold uppercase tracking-wider">ADMIN Role</span>
            <ShieldCheck className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-purple-900 tracking-tight">{adminCount}</p>
          <p className="text-[11px] text-purple-600 font-medium">Quản trị & Hệ thống</p>
        </div>

        {/* KITCHEN */}
        <div
          onClick={() => setRoleFilter(roleFilter === 'KITCHEN' ? 'ALL' : 'KITCHEN')}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            roleFilter === 'KITCHEN'
              ? 'bg-amber-50/80 border-amber-300 shadow-sm'
              : 'bg-white border-slate-200/90 hover:border-amber-200'
          }`}
        >
          <div className="flex items-center justify-between text-amber-700">
            <span className="text-[11px] font-bold uppercase tracking-wider">KITCHEN Role</span>
            <ChefHat className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-amber-900 tracking-tight">{kitchenCount}</p>
          <p className="text-[11px] text-amber-600 font-medium">Màn hình Bếp KDS</p>
        </div>

        {/* WAITER */}
        <div
          onClick={() => setRoleFilter(roleFilter === 'WAITER' ? 'ALL' : 'WAITER')}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            roleFilter === 'WAITER'
              ? 'bg-emerald-50/80 border-emerald-300 shadow-sm'
              : 'bg-white border-slate-200/90 hover:border-emerald-200'
          }`}
        >
          <div className="flex items-center justify-between text-emerald-700">
            <span className="text-[11px] font-bold uppercase tracking-wider">WAITER Role</span>
            <Utensils className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-emerald-900 tracking-tight">{waiterCount}</p>
          <p className="text-[11px] text-emerald-600 font-medium">Phục vụ & Thu ngân POS</p>
        </div>

        {/* Keycloak Realm Status */}
        <div className="col-span-2 sm:col-span-1 bg-slate-900 text-white p-4 rounded-2xl border border-slate-800 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Keycloak Realm</span>
            <Wifi className="w-4 h-4 text-emerald-400 animate-pulse" />
          </div>
          <p className="text-sm font-extrabold text-white truncate font-mono mt-1">
            {keycloakConfig.realm}
          </p>
          <button
            type="button"
            disabled={isSyncing}
            onClick={handleManualSync}
            className="mt-2 text-[10px] text-indigo-300 hover:text-white font-bold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Đang đồng bộ...' : 'Đồng bộ API ngay'}</span>
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Bar */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Tìm kiếm theo Tên, Keycloak Username, Email, Số điện thoại hoặc UUID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none transition-all"
            />
          </div>

          {/* Filter Dropdowns */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Filter Role */}
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white text-slate-700 outline-none cursor-pointer"
            >
              <option value="ALL">Tất cả Keycloak Roles</option>
              <option value="ADMIN">ADMIN - Quản trị viên</option>
              <option value="KITCHEN">KITCHEN - Đầu bếp (KDS)</option>
              <option value="WAITER">WAITER - Nhân viên Phục vụ</option>
            </select>

            {/* Filter Branch */}
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white text-slate-700 outline-none cursor-pointer"
            >
              <option value="ALL">Tất cả Cơ sở</option>
              {restaurants.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>

            {/* Filter Status */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white text-slate-700 outline-none cursor-pointer"
            >
              <option value="ALL">Tất cả Trạng thái</option>
              <option value="ACTIVE">Đang hoạt động (enabled)</option>
              <option value="DISABLED">Đã khóa (disabled)</option>
            </select>

            {/* Reset Filter or Reset Data */}
            {(searchQuery || roleFilter !== 'ALL' || branchFilter !== 'ALL' || statusFilter !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setRoleFilter('ALL');
                  setBranchFilter('ALL');
                  setStatusFilter('ALL');
                }}
                className="px-3 py-2 rounded-xl border border-rose-200 text-rose-700 text-xs font-bold hover:bg-rose-50 transition-colors cursor-pointer"
              >
                Xóa bộ lọc
              </button>
            )}

            <button
              type="button"
              onClick={resetToDefaultData}
              title="Khôi phục dữ liệu nhân sự mẫu ban đầu"
              className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Error Alert Banner */}
      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-2xl flex items-center justify-between gap-4 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={handleManualSync}
            className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold transition-all shrink-0 cursor-pointer"
          >
            Thử kết nối lại
          </button>
        </div>
      )}

      {/* Staff Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100/80 text-slate-600 font-bold uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">Nhân viên & Keycloak User</th>
                <th className="py-3.5 px-4">Keycloak Role</th>
                <th className="py-3.5 px-4">Cơ sở & Ca làm việc</th>
                <th className="py-3.5 px-4">Liên hệ</th>
                <th className="py-3.5 px-4 text-center">Trạng thái Keycloak</th>
                <th className="py-3.5 px-4 text-right">Thao tác</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 font-medium">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <RefreshCw className="w-6 h-6 text-blue-600 animate-spin" />
                      <p className="font-bold text-slate-700">Đang tải dữ liệu từ Identity API Gateway...</p>
                    </div>
                  </td>
                </tr>
              ) : filteredStaffs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    <div className="max-w-xs mx-auto space-y-2">
                      <Users className="w-8 h-8 text-slate-300 mx-auto" />
                      <p className="font-bold text-slate-800">Không tìm thấy nhân viên phù hợp</p>
                      <p className="text-xs text-slate-400">
                        Thử điều chỉnh lại bộ lọc tìm kiếm hoặc thêm nhân viên mới.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredStaffs.map((staff) => {
                  const meta = ROLE_META[staff.role];

                  return (
                    <tr key={staff.id} className="hover:bg-slate-50/80 transition-colors group">
                      {/* Avatar & Name */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={
                              staff.avatarUrl ||
                              'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
                            }
                            alt={staff.fullName}
                            className="w-10 h-10 rounded-xl object-cover ring-2 ring-slate-100"
                          />
                          <div className="space-y-0.5">
                            <p
                              onClick={() => setSelectedStaffForDetail(staff)}
                              className="font-bold text-slate-900 text-sm hover:text-blue-600 cursor-pointer transition-colors"
                            >
                              {staff.fullName}
                            </p>
                            <p className="text-[11px] font-mono text-slate-500 flex items-center gap-1.5">
                              <span className="text-indigo-600 font-bold">@{staff.username}</span>
                              <span>•</span>
                              <span className="text-slate-400">UUID: {staff.id.substring(0, 8)}...</span>
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Keycloak Role */}
                      <td className="py-3.5 px-4">
                        <div className="inline-flex items-center gap-1.5">
                          <select
                            value={staff.role}
                            onChange={async (e) => {
                              try {
                                await updateStaffRole(staff.id, e.target.value as KeycloakRole);
                              } catch (err: any) {
                                alert(err?.message || 'Cập nhật role thất bại');
                              }
                            }}
                            className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border cursor-pointer outline-none transition-all ${meta.badgeBg}`}
                          >
                            <option value="ADMIN">ADMIN</option>
                            <option value="KITCHEN">KITCHEN</option>
                            <option value="WAITER">WAITER</option>
                          </select>
                        </div>
                      </td>

                      {/* Restaurant Branch & Shift */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5">
                          <p className="font-bold text-slate-800 flex items-center gap-1">
                            <Building2 className="w-3.5 h-3.5 text-slate-400" />
                            <span>{staff.restaurantName}</span>
                          </p>
                          <p className="text-[11px] text-slate-500 flex items-center gap-1">
                            <Clock className="w-3 h-3 text-amber-500" />
                            <span>{staff.shift}</span>
                          </p>
                        </div>
                      </td>

                      {/* Contact */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5">
                          <p className="text-slate-800 font-medium flex items-center gap-1">
                            <Mail className="w-3.5 h-3.5 text-slate-400" />
                            <span>{staff.email}</span>
                          </p>
                          <p className="text-slate-500 text-[11px] flex items-center gap-1">
                            <Phone className="w-3 h-3 text-slate-400" />
                            <span>{staff.phone}</span>
                          </p>
                        </div>
                      </td>

                      {/* Keycloak Status Switch */}
                      <td className="py-3.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await toggleStaffStatus(staff.id);
                            } catch (err: any) {
                              alert(err?.message || 'Thao tác trạng thái thất bại');
                            }
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                            staff.enabled
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                          }`}
                        >
                          {staff.enabled ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Hoạt động</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5 text-rose-600" />
                              <span>Đã khóa</span>
                            </>
                          )}
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Detail */}
                          <button
                            type="button"
                            onClick={() => setSelectedStaffForDetail(staff)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                            title="Xem chi tiết & Token JWT"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Reset Password */}
                          <button
                            type="button"
                            onClick={() => setSelectedStaffForResetPwd(staff)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                            title="Đặt lại mật khẩu Keycloak"
                          >
                            <KeyRound className="w-4 h-4" />
                          </button>

                          {/* Delete */}
                          <button
                            type="button"
                            onClick={async () => {
                              if (confirm(`Bạn có chắc chắn muốn xóa user Keycloak [${staff.username}]?`)) {
                                try {
                                  await deleteStaff(staff.id);
                                } catch (err: any) {
                                  alert(err?.message || 'Xóa user thất bại');
                                }
                              }
                            }}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Xóa tài khoản Keycloak"
                          >
                            <Trash2 className="w-4 h-4" />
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

      {/* Modals Mounting */}
      <CreateStaffModal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} />

      <StaffDetailModal
        staff={selectedStaffForDetail}
        isOpen={!!selectedStaffForDetail}
        onClose={() => setSelectedStaffForDetail(null)}
        onOpenResetPasswordModal={(st) => {
          setSelectedStaffForDetail(null);
          setSelectedStaffForResetPwd(st);
        }}
      />

      <KeycloakConfigModal isOpen={isConfigOpen} onClose={() => setIsConfigOpen(false)} />

      <ResetPasswordModal
        staff={selectedStaffForResetPwd}
        isOpen={!!selectedStaffForResetPwd}
        onClose={() => setSelectedStaffForResetPwd(null)}
      />

      <RolePermissionsMatrixModal isOpen={isMatrixOpen} onClose={() => setIsMatrixOpen(false)} />
    </div>
  );
};
