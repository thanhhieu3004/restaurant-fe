import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  ChefHat,
  Utensils,
  KeyRound,
  Building2,
  Clock,
  CheckCircle2,
  XCircle,
  Edit2,
  Lock,
  Unlock,
  Trash2,
  Terminal,
  Activity,
  User,
  Copy,
  Check,
} from 'lucide-react';
import type { Staff, KeycloakRole, StaffShift } from '../../types/staff';
import { ROLE_META } from '../../types/staff';
import { useStaff } from '../../context/StaffContext';
import { useRestaurant } from '../../context/RestaurantContext';

interface StaffDetailModalProps {
  staff: Staff | null;
  isOpen: boolean;
  onClose: () => void;
  onOpenResetPasswordModal: (staff: Staff) => void;
}

export const StaffDetailModal: React.FC<StaffDetailModalProps> = ({
  staff,
  isOpen,
  onClose,
  onOpenResetPasswordModal,
}) => {
  const { updateStaff, toggleStaffStatus, updateStaffRole, deleteStaff, activityLogs } = useStaff();
  const { restaurants } = useRestaurant();

  const [activeTab, setActiveTab] = useState<'info' | 'jwt' | 'logs'>('info');
  const [isEditing, setIsEditing] = useState(false);
  const [copiedJwt, setCopiedJwt] = useState(false);

  // Edit state
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRestaurantId, setEditRestaurantId] = useState<number>(1);
  const [editShift, setEditShift] = useState<StaffShift>('Sáng (06:00 - 14:00)');
  const [editNotes, setEditNotes] = useState('');

  if (!isOpen || !staff) return null;

  const userLogs = activityLogs.filter((l) => l.staffId === staff.id);

  const startEdit = () => {
    setEditFirstName(staff.firstName);
    setEditLastName(staff.lastName);
    setEditPhone(staff.phone);
    setEditEmail(staff.email);
    setEditRestaurantId(staff.restaurantId);
    setEditShift(staff.shift);
    setEditNotes(staff.notes || '');
    setIsEditing(true);
  };

  const saveEdit = async () => {
    const selectedRestaurant = restaurants.find((r) => r.id === Number(editRestaurantId));
    const restaurantName = selectedRestaurant
      ? `${selectedRestaurant.name} - ${selectedRestaurant.address}`
      : staff.restaurantName;

    try {
      await updateStaff(staff.id, {
        firstName: editFirstName.trim(),
        lastName: editLastName.trim(),
        phone: editPhone.trim(),
        email: editEmail.trim(),
        restaurantId: Number(editRestaurantId),
        restaurantName,
        shift: editShift,
        notes: editNotes.trim(),
      });
      setIsEditing(false);
    } catch (err: any) {
      alert(err?.message || 'Cập nhật thông tin thất bại');
    }
  };

  // Simulated Keycloak JWT Token Payload
  const jwtPayload = {
    exp: Math.floor(Date.now() / 1000) + 3600,
    iat: Math.floor(Date.now() / 1000),
    auth_time: Math.floor(Date.now() / 1000) - 1200,
    jti: 'f5d1a2c3-4b51-40f8-a1e9-7c83f231e2d4',
    iss: `http://localhost:8080/auth/realms/${staff.keycloakRealm}`,
    aud: 'account',
    sub: staff.id,
    typ: 'Bearer',
    azp: 'restaurant-backend-app',
    session_state: '7a8b9c0d-1234-5678-90ab-cdef12345678',
    name: staff.fullName,
    given_name: staff.firstName,
    family_name: staff.lastName,
    preferred_username: staff.username,
    email: staff.email,
    email_verified: staff.emailVerified,
    realm_access: {
      roles: ['default-roles-restaurant-realm', 'offline_access', 'uma_authorization', `role_${staff.role.toLowerCase()}`],
    },
    resource_access: {
      'restaurant-backend-app': {
        roles: [staff.role, ...(staff.additionalRoles || [])],
      },
      account: {
        roles: ['manage-account', 'manage-account-links', 'view-profile'],
      },
    },
    scope: 'openid profile email',
    groups: staff.keycloakGroups || ['/Staff'],
    restaurant_id: staff.restaurantId,
    working_shift: staff.shift,
  };

  const copyJwtToClipboard = () => {
    navigator.clipboard.writeText(JSON.stringify(jwtPayload, null, 2));
    setCopiedJwt(true);
    setTimeout(() => setCopiedJwt(false), 2000);
  };

  const meta = ROLE_META[staff.role];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto animate-fadeIn">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl my-8 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Top Banner with Avatar & Keycloak Identity */}
        <div className="bg-slate-900 text-white p-6 relative shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div className="relative">
              <img
                src={staff.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
                alt={staff.fullName}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover ring-4 ring-white/20 shadow-md"
              />
              <span
                className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-slate-900 flex items-center justify-center ${
                  staff.enabled ? 'bg-emerald-500' : 'bg-rose-500'
                }`}
                title={staff.enabled ? 'Tài khoản Keycloak đang hoạt động' : 'Tài khoản đã bị khóa'}
              >
                {staff.enabled ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-white" />
                )}
              </span>
            </div>

            <div className="space-y-1.5 flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${meta.badgeBg}`}>
                  {staff.role === 'ADMIN' && <ShieldCheck className="w-3.5 h-3.5" />}
                  {staff.role === 'KITCHEN' && <ChefHat className="w-3.5 h-3.5" />}
                  {staff.role === 'WAITER' && <Utensils className="w-3.5 h-3.5" />}
                  <span>{meta.label}</span>
                </span>

                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[11px] font-mono border border-slate-700">
                  <KeyRound className="w-3 h-3 text-indigo-400" />
                  <span>@{staff.username}</span>
                </span>
              </div>

              <h2 className="text-xl font-extrabold text-white tracking-tight truncate">
                {staff.fullName}
              </h2>

              <p className="text-xs text-slate-400 flex items-center gap-2 font-mono">
                <span>UUID: {staff.id}</span>
                <span>•</span>
                <span>Realm: {staff.keycloakRealm}</span>
              </p>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex items-center gap-2 mt-6 pt-4 border-t border-slate-800 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab('info')}
              className={`px-3.5 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'info'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Thông tin nhân sự</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('jwt')}
              className={`px-3.5 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'jwt'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Keycloak JWT Token Payload</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('logs')}
              className={`px-3.5 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'logs'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Lịch sử thao tác ({userLogs.length})</span>
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* TAB 1: INFO */}
          {activeTab === 'info' && (
            <div className="space-y-6">
              {/* Quick Keycloak Action Toolbar */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-700">Đổi Keycloak Role:</span>
                  {(['ADMIN', 'KITCHEN', 'WAITER'] as KeycloakRole[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      disabled={staff.role === r}
                      onClick={async () => {
                        try {
                          await updateStaffRole(staff.id, r);
                        } catch (err: any) {
                          alert(err?.message || 'Chuyển role thất bại');
                        }
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        staff.role === r
                          ? 'bg-slate-900 text-white cursor-default'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await toggleStaffStatus(staff.id);
                      } catch (err: any) {
                        alert(err?.message || 'Đổi trạng thái tài khoản thất bại');
                      }
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      staff.enabled
                        ? 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                        : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                    }`}
                  >
                    {staff.enabled ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                    <span>{staff.enabled ? 'Khóa tài khoản Keycloak' : 'Mở khóa tài khoản'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenResetPasswordModal(staff)}
                    className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Đặt lại mật khẩu</span>
                  </button>
                </div>
              </div>

              {/* Editable Profile Information */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <User className="w-4 h-4 text-blue-600" />
                    <span>Chi tiết sơ yếu lý lịch & Phân công</span>
                  </h3>

                  {!isEditing ? (
                    <button
                      type="button"
                      onClick={startEdit}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Chỉnh sửa thông tin</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsEditing(false)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        onClick={saveEdit}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 cursor-pointer"
                      >
                        Lưu thông tin
                      </button>
                    </div>
                  )}
                </div>

                {!isEditing ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-1">
                      <p className="text-[11px] font-semibold text-slate-400 uppercase">Họ và tên</p>
                      <p className="font-bold text-slate-900 text-sm">{staff.fullName}</p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-1">
                      <p className="text-[11px] font-semibold text-slate-400 uppercase">Email & Điện thoại</p>
                      <p className="font-bold text-slate-900">{staff.email}</p>
                      <p className="text-slate-600">{staff.phone}</p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-1">
                      <p className="text-[11px] font-semibold text-slate-400 uppercase">Cơ sở công tác</p>
                      <p className="font-bold text-slate-900 flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-blue-600" />
                        <span>{staff.restaurantName}</span>
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-1">
                      <p className="text-[11px] font-semibold text-slate-400 uppercase">Ca làm việc & Lần đăng nhập cuối</p>
                      <p className="font-bold text-slate-900 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        <span>{staff.shift}</span>
                      </p>
                      <p className="text-slate-500">Đăng nhập: {staff.lastLogin || 'Chưa từng đăng nhập'}</p>
                    </div>

                    <div className="md:col-span-2 p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-1">
                      <p className="text-[11px] font-semibold text-slate-400 uppercase">Ghi chú nhân sự</p>
                      <p className="text-slate-700 italic">{staff.notes || 'Không có ghi chú thêm.'}</p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Họ & Tên đệm</label>
                      <input
                        type="text"
                        value={editLastName}
                        onChange={(e) => setEditLastName(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Tên</label>
                      <input
                        type="text"
                        value={editFirstName}
                        onChange={(e) => setEditFirstName(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Email</label>
                      <input
                        type="email"
                        value={editEmail}
                        onChange={(e) => setEditEmail(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Điện thoại</label>
                      <input
                        type="tel"
                        value={editPhone}
                        onChange={(e) => setEditPhone(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Cơ sở làm việc</label>
                      <select
                        value={editRestaurantId}
                        onChange={(e) => setEditRestaurantId(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                      >
                        {restaurants.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Ca trực</label>
                      <select
                        value={editShift}
                        onChange={(e) => setEditShift(e.target.value as StaffShift)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                      >
                        <option value="Sáng (06:00 - 14:00)">Sáng (06:00 - 14:00)</option>
                        <option value="Chiều (14:00 - 22:00)">Chiều (14:00 - 22:00)</option>
                        <option value="Tối (22:00 - 06:00)">Tối (22:00 - 06:00)</option>
                        <option value="Xoay ca">Xoay ca</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-slate-700 mb-1">Ghi chú</label>
                      <textarea
                        rows={2}
                        value={editNotes}
                        onChange={(e) => setEditNotes(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: KEYCLOAK JWT PAYLOAD */}
          {activeTab === 'jwt' && (
            <div className="space-y-4">
              <div className="bg-slate-900 text-slate-200 p-4 rounded-xl border border-slate-800 space-y-3 font-mono text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <div className="flex items-center gap-2 text-indigo-400 font-bold">
                    <Terminal className="w-4 h-4" />
                    <span>Decoded Keycloak OpenID Bearer Token</span>
                  </div>

                  <button
                    type="button"
                    onClick={copyJwtToClipboard}
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    {copiedJwt ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedJwt ? 'Đã sao chép' : 'Copy JSON'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                    <p className="text-slate-400 font-sans font-semibold">Realm Access Roles:</p>
                    <p className="text-indigo-300">
                      {JSON.stringify(jwtPayload.realm_access.roles)}
                    </p>
                  </div>

                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                    <p className="text-slate-400 font-sans font-semibold">Resource Access Client Roles:</p>
                    <p className="text-emerald-300">
                      {JSON.stringify(jwtPayload.resource_access['restaurant-backend-app'].roles)}
                    </p>
                  </div>
                </div>

                <pre className="p-4 rounded-xl bg-slate-950 text-slate-300 text-[11px] overflow-x-auto max-h-80 leading-relaxed border border-slate-800">
                  {JSON.stringify(jwtPayload, null, 2)}
                </pre>
              </div>
            </div>
          )}

          {/* TAB 3: ACTIVITY LOGS */}
          {activeTab === 'logs' && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Nhật ký sự kiện tài khoản ({userLogs.length})
              </h3>

              {userLogs.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
                  Chưa có nhật ký ghi nhận cho nhân viên này.
                </div>
              ) : (
                <div className="space-y-2">
                  {userLogs.map((log) => (
                    <div
                      key={log.id}
                      className="p-3.5 rounded-xl border border-slate-200 bg-white shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              log.status === 'SUCCESS'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {log.action}
                          </span>
                          <span className="font-bold text-slate-800">{log.details}</span>
                        </div>
                        <p className="text-[11px] text-slate-400">IP: {log.ipAddress}</p>
                      </div>

                      <span className="text-[11px] text-slate-400 font-mono shrink-0">
                        {new Date(log.createdAt).toLocaleString('vi-VN')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={async () => {
              if (confirm(`Bạn có chắc chắn muốn xóa vĩnh viễn tài khoản Keycloak của ${staff.fullName}?`)) {
                try {
                  await deleteStaff(staff.id);
                  onClose();
                } catch (err: any) {
                  alert(err?.message || 'Xóa tài khoản thất bại');
                }
              }
            }}
            className="px-3.5 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Xóa tài khoản Keycloak</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-semibold text-xs transition-all cursor-pointer"
          >
            Đóng cửa sổ
          </button>
        </div>
      </div>
    </div>
  );
};
