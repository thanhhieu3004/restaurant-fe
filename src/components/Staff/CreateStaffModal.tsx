import React, { useState } from 'react';
import {
  X,
  UserPlus,
  ShieldCheck,
  ChefHat,
  Utensils,
  Eye,
  EyeOff,
  Building2,
  Mail,
  Phone,
  Lock,
  KeyRound,
  AlertCircle,
} from 'lucide-react';
import { useStaff } from '../../context/StaffContext';
import { useRestaurant } from '../../context/RestaurantContext';
import type { KeycloakRole, StaffShift } from '../../types/staff';
import { ROLE_META } from '../../types/staff';

interface CreateStaffModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CreateStaffModal: React.FC<CreateStaffModalProps> = ({ isOpen, onClose }) => {
  const { addStaff } = useStaff();
  const { restaurants } = useRestaurant();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<KeycloakRole>('WAITER');
  const [restaurantId, setRestaurantId] = useState<number>(
    restaurants.length > 0 ? restaurants[0].id : 1
  );
  const [shift, setShift] = useState<StaffShift>('Sáng (06:00 - 14:00)');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [emailVerified, setEmailVerified] = useState(true);
  const [sendUpdatePasswordEmail, setSendUpdatePasswordEmail] = useState(true);
  const [notes, setNotes] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!username.trim()) {
      setErrorMsg('Vui lòng nhập Tên đăng nhập Keycloak');
      return;
    }

    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Vui lòng nhập Email hợp lệ');
      return;
    }

    if (!firstName.trim() || !lastName.trim()) {
      setErrorMsg('Vui lòng nhập đầy đủ Họ và Tên nhân viên');
      return;
    }

    if (!phone.trim()) {
      setErrorMsg('Vui lòng nhập số điện thoại');
      return;
    }

    if (!password.trim() && !sendUpdatePasswordEmail) {
      setErrorMsg('Vui lòng nhập Mật khẩu ban đầu hoặc chọn Gửi email cập nhật mật khẩu qua Keycloak');
      return;
    }

    const selectedRestaurant = restaurants.find((r) => r.id === Number(restaurantId));
    const restaurantName = selectedRestaurant
      ? `${selectedRestaurant.name} - ${selectedRestaurant.address}`
      : 'Cơ sở 1 - Quận 1, TP.HCM';

    // Auto generate default avatar if empty
    const finalAvatar =
      avatarUrl.trim() ||
      `https://images.unsplash.com/photo-${
        role === 'ADMIN'
          ? '1534528741775-53994a69daeb'
          : role === 'KITCHEN'
          ? '1577219491135-ce391730fb2c'
          : '1524504388940-b1c1722653e1'
      }?w=150&auto=format&fit=crop&q=80`;

    setIsSubmitting(true);
    try {
      await addStaff(
        {
          username: username.trim().toLowerCase(),
          email: email.trim().toLowerCase(),
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phone: phone.trim(),
          role,
          restaurantId: Number(restaurantId),
          restaurantName,
          shift,
          enabled,
          emailVerified,
          avatarUrl: finalAvatar,
          notes: notes.trim(),
        },
        password,
        sendUpdatePasswordEmail
      );

      // Reset & close
      setUsername('');
      setEmail('');
      setFirstName('');
      setLastName('');
      setPhone('');
      setPassword('');
      setNotes('');
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Đăng ký nhân viên thất bại');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto animate-fadeIn">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl my-8 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/30 border border-blue-400/30 flex items-center justify-center text-blue-300">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-indigo-500/30 text-indigo-200 text-[11px] font-medium border border-indigo-400/20 mb-0.5">
                <KeyRound className="w-3 h-3 text-indigo-300" />
                <span>Keycloak User Creation</span>
              </div>
              <h3 className="text-lg font-bold tracking-tight text-white">
                Thêm nhân viên mới vào Keycloak Realm
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form Content */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6 flex-1">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Keycloak Role Selection Cards */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              1. Chọn Role Keycloak (Quyền truy cập) <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(['ADMIN', 'KITCHEN', 'WAITER'] as KeycloakRole[]).map((rKey) => {
                const meta = ROLE_META[rKey];
                const isSelected = role === rKey;
                return (
                  <button
                    key={rKey}
                    type="button"
                    onClick={() => setRole(rKey)}
                    className={`p-3.5 rounded-xl border-2 text-left transition-all cursor-pointer relative flex flex-col justify-between ${
                      isSelected
                        ? `bg-white ${meta.borderColor} shadow-md ring-2 ring-blue-500/20`
                        : 'bg-slate-50/70 border-slate-200 hover:bg-slate-100/80 hover:border-slate-300'
                    }`}
                  >
                    {isSelected && (
                      <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-blue-600 ring-2 ring-white" />
                    )}
                    <div>
                      <div className="flex items-center gap-2 mb-1.5">
                        {rKey === 'ADMIN' && <ShieldCheck className="w-4 h-4 text-purple-600" />}
                        {rKey === 'KITCHEN' && <ChefHat className="w-4 h-4 text-amber-600" />}
                        {rKey === 'WAITER' && <Utensils className="w-4 h-4 text-emerald-600" />}
                        <span className="text-xs font-extrabold text-slate-900">{rKey}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                        {rKey === 'ADMIN' && 'Toàn quyền quản trị nhà hàng & hệ thống'}
                        {rKey === 'KITCHEN' && 'Chỉ màn hình KDS Bếp nấu & Món ăn'}
                        {rKey === 'WAITER' && 'Order bàn, Phục vụ & Thu ngân POS'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Basic User Credentials */}
          <div className="space-y-4 pt-2">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-blue-600" />
              <span>2. Thông tin định danh Keycloak (Credentials)</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Keycloak Username <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. kc_waiter_nam"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none transition-all"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Tên đăng nhập không dấu, dùng để login hệ thống SSO Keycloak.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Địa chỉ Email <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    placeholder="nam.nguyen@restaurant.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none transition-all"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Họ & Tên đệm <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Nguyễn Văn"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tên nhân viên <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Nam"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Số điện thoại <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="tel"
                  required
                  placeholder="0912345678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none transition-all"
                />
              </div>
            </div>
          </div>

          {/* Restaurant Branch & Shift Assignment */}
          <div className="space-y-4 pt-2 border-t border-slate-100">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
              <span>3. Phân công Cơ sở nhà hàng & Ca làm việc</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Cơ sở nhà hàng công tác <span className="text-rose-500">*</span>
                </label>
                <select
                  value={restaurantId}
                  onChange={(e) => setRestaurantId(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none transition-all"
                >
                  {restaurants.map((res) => (
                    <option key={res.id} value={res.id}>
                      {res.name} ({res.address})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ca làm việc mặc định <span className="text-rose-500">*</span>
                </label>
                <select
                  value={shift}
                  onChange={(e) => setShift(e.target.value as StaffShift)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none transition-all"
                >
                  <option value="Sáng (06:00 - 14:00)">Sáng (06:00 - 14:00)</option>
                  <option value="Chiều (14:00 - 22:00)">Chiều (14:00 - 22:00)</option>
                  <option value="Tối (22:00 - 06:00)">Tối (22:00 - 06:00)</option>
                  <option value="Xoay ca">Xoay ca linh hoạt</option>
                </select>
              </div>
            </div>
          </div>

          {/* Password & Keycloak Action Options */}
          <div className="space-y-4 pt-2 border-t border-slate-100">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-blue-600" />
              <span>4. Mật khẩu & Cấu hình kích hoạt Keycloak</span>
            </h4>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mật khẩu khởi tạo ban đầu
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Nhập mật khẩu (ví dụ: Keycloak@2026)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                />
                <span className="font-semibold text-slate-800">
                  Kích hoạt tài khoản ngay trên Keycloak (enabled: true)
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={emailVerified}
                  onChange={(e) => setEmailVerified(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                />
                <span className="font-semibold text-slate-800">
                  Đánh dấu Email đã xác thực (emailVerified: true)
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sendUpdatePasswordEmail}
                  onChange={(e) => setSendUpdatePasswordEmail(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                />
                <span className="font-semibold text-slate-800 text-indigo-700">
                  Gửi email hành động Keycloak "UPDATE_PASSWORD" (Bắt buộc đổi mật khẩu khi đăng nhập lần đầu)
                </span>
              </label>
            </div>
          </div>

          {/* Notes & Avatar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Link ảnh đại diện Avatar (Tùy chọn)
              </label>
              <input
                type="url"
                placeholder="https://images.unsplash.com/photo-..."
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ghi chú thêm về nhân sự (Tùy chọn)
              </label>
              <textarea
                rows={1}
                placeholder="Ghi chú kinh nghiệm, chứng chỉ..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none transition-all resize-none"
              />
            </div>
          </div>

          {/* Footer actions */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold text-xs transition-all shadow-md shadow-blue-500/20 flex items-center gap-2 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>{isSubmitting ? 'Đang tạo nhân viên...' : 'Tạo Nhân Viên Trong Keycloak'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
