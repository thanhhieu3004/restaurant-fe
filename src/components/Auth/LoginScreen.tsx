import React, { useState } from 'react';
import {
  UtensilsCrossed,
  Lock,
  User,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowRight,
  Loader2,
  Building2,
  Sparkles,
  ShieldCheck,
  Utensils,
  ChefHat,
  Copy,
  Check,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface TestAccount {
  role: 'ADMIN' | 'WAITER' | 'KITCHEN';
  roleName: string;
  username: string;
  password: string;
  description: string;
  badgeBg: string;
  badgeText: string;
  borderColor: string;
  btnBg: string;
  icon: React.ReactNode;
}

const TEST_ACCOUNTS: TestAccount[] = [
  {
    role: 'ADMIN',
    roleName: 'Quản trị viên (Admin)',
    username: 'admin',
    password: 'admin',
    description: 'Toàn quyền quản lý chuỗi nhà hàng, tầng bàn, menu món, nhân sự & tài chính',
    badgeBg: 'bg-purple-100 dark:bg-purple-950/50',
    badgeText: 'text-purple-700 dark:text-purple-300',
    borderColor: 'border-purple-200 dark:border-purple-800/60 hover:border-purple-400',
    btnBg: 'bg-purple-600 hover:bg-purple-700 active:bg-purple-800 text-white',
    icon: <ShieldCheck className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />,
  },
  {
    role: 'WAITER',
    roleName: 'Nhân viên phục vụ (Waiter)',
    username: 'waiter',
    password: 'waiter',
    description: 'Mở bàn ăn, tạo đơn đặt món POS tại bàn, quản lý danh sách đặt bàn & khách hàng',
    badgeBg: 'bg-emerald-100 dark:bg-emerald-950/50',
    badgeText: 'text-emerald-700 dark:text-emerald-300',
    borderColor: 'border-emerald-200 dark:border-emerald-800/60 hover:border-emerald-400',
    btnBg: 'bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white',
    icon: <Utensils className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />,
  },
  {
    role: 'KITCHEN',
    roleName: 'Bếp trưởng & Điều phối (Kitchen)',
    username: 'kitchen',
    password: 'kitchen',
    description: 'Màn hình KDS điều phối bếp, tiếp nhận món chờ nấu & cập nhật tiến độ hoàn thành',
    badgeBg: 'bg-amber-100 dark:bg-amber-950/50',
    badgeText: 'text-amber-700 dark:text-amber-300',
    borderColor: 'border-amber-200 dark:border-amber-800/60 hover:border-amber-400',
    btnBg: 'bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white',
    icon: <ChefHat className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />,
  },
];

export const LoginScreen: React.FC = () => {
  const { login, isLoading, error, clearError } = useAuth();

  const [username, setUsername] = useState<string>('admin');
  const [password, setPassword] = useState<string>('admin');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [rememberMe, setRememberMe] = useState<boolean>(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) return;
    await login(username, password);
  };

  const handleQuickLogin = async (acc: TestAccount) => {
    clearError();
    setUsername(acc.username);
    setPassword(acc.password);
    await login(acc.username, acc.password);
  };

  const handleFillOnly = (acc: TestAccount) => {
    clearError();
    setUsername(acc.username);
    setPassword(acc.password);
  };

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 sm:p-6 lg:p-8 relative overflow-hidden font-sans">
      {/* Background Ambient Decorative Lights */}
      <div className="absolute top-1/4 -left-32 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-6xl bg-white rounded-3xl shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 z-10 border border-slate-100">
        {/* Left Column: Branding & Overview */}
        <div className="lg:col-span-5 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 sm:p-8 lg:p-10 text-white flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-64 h-64 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />

          {/* Top Logo Header */}
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-500 to-indigo-500 flex items-center justify-center text-white shadow-lg shadow-blue-500/30 shrink-0">
                <UtensilsCrossed className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-white">
                  RestaurantOS
                </h1>
                <p className="text-xs text-indigo-200 font-medium">
                  Quản lý Bán hàng & Bếp KDS
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-semibold border border-blue-400/30">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Phiên bản v2.5 Enterprise</span>
              </span>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white leading-snug">
                Hệ thống quản lý nhà hàng & phân quyền đa vai trò
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                Hỗ trợ 3 nhóm vai trò người dùng chuẩn xác: <strong>ADMIN</strong>, <strong>WAITER</strong>, và <strong>KITCHEN</strong>.
              </p>
            </div>
          </div>

          {/* Middle Role Feature Pills */}
          <div className="my-6 space-y-3">
            {TEST_ACCOUNTS.map((acc) => (
              <div
                key={acc.role}
                onClick={() => handleFillOnly(acc)}
                className="p-3.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors cursor-pointer flex items-start gap-3"
              >
                <div className="p-2 rounded-lg bg-white/10 mt-0.5 shrink-0">
                  {acc.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-white">Role {acc.role}</p>
                    <span className="text-[10px] text-blue-300 font-mono bg-blue-500/20 px-1.5 py-0.5 rounded">
                      {acc.username} / {acc.password}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 line-clamp-2 mt-0.5">
                    {acc.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Footer Branch Info */}
          <div className="pt-4 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
            <div className="flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-blue-400" />
              <span>Hệ thống 3 cơ sở chính</span>
            </div>
            <span>Bảo mật Keycloak OAuth</span>
          </div>
        </div>

        {/* Right Column: Test Accounts for HR & Login Form */}
        <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between bg-white space-y-6">
          <div>
            {/* Header Title */}
            <div className="mb-5">
              <h3 className="text-2xl font-bold text-slate-900 tracking-tight">
                Đăng nhập hệ thống
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Chọn tài khoản kiểm thử bên dưới để đăng nhập nhanh, hoặc điền trực tiếp thông tin.
              </p>
            </div>

            {/* HR / TESTER DEMO ACCOUNTS CARD BOX */}
            <div className="mb-6 p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-blue-100 rounded-lg text-blue-700">
                    <Zap className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">
                      Tài khoản & Mật khẩu mẫu (Dành cho HR / Tester)
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Bấm &quot;Đăng nhập nhanh&quot; để vào ngay hệ thống theo từng vai trò
                    </p>
                  </div>
                </div>
                {copiedKey && (
                  <span className="text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 animate-fade-in">
                    ✓ Đã sao chép!
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {TEST_ACCOUNTS.map((acc) => (
                  <div
                    key={acc.role}
                    className={`p-3 rounded-xl border bg-white transition-all shadow-2xs hover:shadow-xs flex flex-col justify-between ${acc.borderColor} ${
                      username === acc.username ? 'ring-2 ring-blue-500/30 border-blue-400 bg-blue-50/20' : ''
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1.5">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${acc.badgeBg} ${acc.badgeText}`}>
                          {acc.icon}
                          <span>{acc.role}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleFillOnly(acc)}
                          title="Điền vào form"
                          className="text-[10px] text-slate-400 hover:text-slate-700 font-medium cursor-pointer"
                        >
                          Điền form
                        </button>
                      </div>

                      {/* Username & Password Display */}
                      <div className="space-y-1 my-2 text-[11px]">
                        <div className="flex items-center justify-between bg-slate-50 px-2 py-1 rounded border border-slate-100 font-mono">
                          <span className="text-slate-500 text-[10px]">User:</span>
                          <div className="flex items-center gap-1 font-bold text-slate-800">
                            <span>{acc.username}</span>
                            <button
                              type="button"
                              onClick={() => handleCopy(acc.username, `u-${acc.role}`)}
                              className="text-slate-400 hover:text-slate-600 cursor-pointer p-0.5"
                              title="Sao chép tên đăng nhập"
                            >
                              {copiedKey === `u-${acc.role}` ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between bg-slate-50 px-2 py-1 rounded border border-slate-100 font-mono">
                          <span className="text-slate-500 text-[10px]">Pass:</span>
                          <div className="flex items-center gap-1 font-bold text-slate-800">
                            <span>{acc.password}</span>
                            <button
                              type="button"
                              onClick={() => handleCopy(acc.password, `p-${acc.role}`)}
                              className="text-slate-400 hover:text-slate-600 cursor-pointer p-0.5"
                              title="Sao chép mật khẩu"
                            >
                              {copiedKey === `p-${acc.role}` ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Quick Login Action Button */}
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => handleQuickLogin(acc)}
                      className={`w-full mt-2 py-1.5 px-2 rounded-lg font-bold text-[11px] transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs disabled:opacity-50 ${acc.btnBg}`}
                    >
                      <Zap className="w-3 h-3" />
                      <span>Đăng nhập {acc.role}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Error or Session Expiry Notification Banner */}
            {error && (
              <div
                className={`mb-5 p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                  error.includes('hết hạn') || error.includes('đăng xuất')
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                <AlertCircle
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    error.includes('hết hạn') || error.includes('đăng xuất')
                      ? 'text-amber-600'
                      : 'text-rose-600'
                  }`}
                />
                <div className="flex-1">
                  <p className="font-semibold">
                    {error.includes('hết hạn') || error.includes('đăng xuất')
                      ? 'Thông báo phiên làm việc'
                      : 'Đăng nhập thất bại'}
                  </p>
                  <p className="mt-0.5 opacity-90">{error}</p>
                </div>
              </div>
            )}

            {/* Credentials Login Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Tên đăng nhập / Email
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => {
                      clearError();
                      setUsername(e.target.value);
                    }}
                    placeholder="Ví dụ: admin, waiter, kitchen..."
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Mật khẩu
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => {
                      clearError();
                      setPassword(e.target.value);
                    }}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-slate-600 font-medium">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
                  />
                  <span>Ghi nhớ đăng nhập</span>
                </label>
                <span className="text-slate-400 text-[11px] font-medium">
                  Chỉ dùng cho thiết bị nội bộ
                </span>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-xs transition-all shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>Đang xác thực với máy chủ...</span>
                  </>
                ) : (
                  <>
                    <span>Đăng nhập hệ thống</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Footer Notice */}
          <div className="pt-4 border-t border-slate-100">
            <p className="text-[11px] text-slate-400 text-center">
              🔒 Hệ thống nội bộ Keycloak OAuth. Hỗ trợ đầy đủ tài khoản thử nghiệm HR: <strong>admin</strong>, <strong>waiter</strong>, <strong>kitchen</strong>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

