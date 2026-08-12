import React, { useState } from 'react';
import {
  UtensilsCrossed,
  Lock,
  User,
  Eye,
  EyeOff,
  AlertCircle,
  ShieldCheck,
  ChefHat,
  Utensils,
  ArrowRight,
  Loader2,
  Building2,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import type { KeycloakRole } from '../../types/staff';

export const LoginScreen: React.FC = () => {
  const { login, isLoading, error, clearError } = useAuth();

  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [rememberMe, setRememberMe] = useState<boolean>(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) return;
    await login(username, password);
  };

  const handleQuickLogin = async (role: KeycloakRole) => {
    clearError();
    let userVal = '';
    let passVal = '';

    if (role === 'ADMIN') {
      userVal = 'admin';
      passVal = 'admin123';
    } else if (role === 'WAITER') {
      userVal = 'waiter';
      passVal = 'waiter123';
    } else if (role === 'KITCHEN') {
      userVal = 'kitchen';
      passVal = 'kitchen123';
    }

    setUsername(userVal);
    setPassword(passVal);
    await login(userVal, passVal);
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 sm:p-6 relative overflow-hidden font-sans">
      {/* Background Ambient Decorative Lights */}
      <div className="absolute top-1/4 -left-32 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 z-10 border border-slate-100">
        {/* Left Column: Branding & Value Props */}
        <div className="lg:col-span-5 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-8 sm:p-10 text-white flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-64 h-64 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />

          {/* Top Logo Header */}
          <div className="space-y-6">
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

            <div className="space-y-3 pt-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-semibold border border-blue-400/30">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Phiên bản v2.5 Enterprise</span>
              </span>
              <h2 className="text-2xl font-bold tracking-tight text-white leading-snug">
                Giải pháp quản lý vận hành nhà hàng chuyên nghiệp
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                Tích hợp phân quyền theo Vai trò (ADMIN, WAITER, KITCHEN). Dữ liệu đồng bộ thời gian thực từ gọi món POS đến màn hình bếp.
              </p>
            </div>
          </div>

          {/* Middle Role Feature Pills */}
          <div className="my-8 space-y-3">
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 flex items-start gap-3">
              <div className="p-2 rounded-lg bg-purple-500/20 text-purple-300 mt-0.5">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Role ADMIN</p>
                <p className="text-[11px] text-slate-300">
                  Toàn quyền quản lý nhà hàng, danh mục món, nhân sự & báo cáo
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 flex items-start gap-3">
              <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-300 mt-0.5">
                <Utensils className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Role WAITER</p>
                <p className="text-[11px] text-slate-300">
                  Mở bàn ăn, ghi đơn order tại bàn, quản lý lịch đặt bàn khách
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 flex items-start gap-3">
              <div className="p-2 rounded-lg bg-amber-500/20 text-amber-300 mt-0.5">
                <ChefHat className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Role KITCHEN</p>
                <p className="text-[11px] text-slate-300">
                  Chế độ bếp KDS điều phối đơn chờ nấu & xác nhận món sẵn sàng
                </p>
              </div>
            </div>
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

        {/* Right Column: Form & Quick Role Select */}
        <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-between bg-white">
          <div>
            <div className="mb-6">
              <h3 className="text-2xl font-bold text-slate-900 tracking-tight">
                Đăng nhập tài khoản
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Nhập tên đăng nhập và mật khẩu được cấp bởi quản trị viên.
              </p>
            </div>

            {/* Error Message Alert Banner */}
            {error && (
              <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5 animate-shake">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold">Đăng nhập thất bại</p>
                  <p className="text-rose-600/90 mt-0.5">{error}</p>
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
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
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
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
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

          {/* Quick Demo Role Picker Section */}
          <div className="mt-8 pt-6 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                ⚡ Đăng nhập nhanh theo Role (Demo):
              </span>
              <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded font-medium">
                1-Click Auto Fill
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* ADMIN Quick Card */}
              <button
                type="button"
                onClick={() => handleQuickLogin('ADMIN')}
                disabled={isLoading}
                className="p-2.5 rounded-xl border border-purple-200 bg-purple-50/50 hover:bg-purple-100/80 hover:border-purple-300 transition-all text-left cursor-pointer group"
              >
                <div className="flex items-center gap-1.5 text-purple-800 font-bold text-xs">
                  <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
                  <span>ADMIN</span>
                </div>
                <p className="text-[11px] text-purple-600/80 mt-0.5 truncate">
                  Quản lý tổng quan
                </p>
                <p className="text-[10px] text-slate-400 mt-1 font-mono">
                  admin / admin123
                </p>
              </button>

              {/* WAITER Quick Card */}
              <button
                type="button"
                onClick={() => handleQuickLogin('WAITER')}
                disabled={isLoading}
                className="p-2.5 rounded-xl border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-100/80 hover:border-emerald-300 transition-all text-left cursor-pointer group"
              >
                <div className="flex items-center gap-1.5 text-emerald-800 font-bold text-xs">
                  <Utensils className="w-3.5 h-3.5 text-emerald-600" />
                  <span>WAITER</span>
                </div>
                <p className="text-[11px] text-emerald-600/80 mt-0.5 truncate">
                  Phục vụ & POS
                </p>
                <p className="text-[10px] text-slate-400 mt-1 font-mono">
                  waiter / waiter123
                </p>
              </button>

              {/* KITCHEN Quick Card */}
              <button
                type="button"
                onClick={() => handleQuickLogin('KITCHEN')}
                disabled={isLoading}
                className="p-2.5 rounded-xl border border-amber-200 bg-amber-50/50 hover:bg-amber-100/80 hover:border-amber-300 transition-all text-left cursor-pointer group"
              >
                <div className="flex items-center gap-1.5 text-amber-800 font-bold text-xs">
                  <ChefHat className="w-3.5 h-3.5 text-amber-600" />
                  <span>KITCHEN</span>
                </div>
                <p className="text-[11px] text-amber-600/80 mt-0.5 truncate">
                  Bếp KDS
                </p>
                <p className="text-[10px] text-slate-400 mt-1 font-mono">
                  kitchen / kitchen123
                </p>
              </button>
            </div>

            <p className="text-[11px] text-slate-400 text-center pt-2">
              🔒 Hệ thống nội bộ không hỗ trợ đăng ký công khai. Nếu quên mật khẩu, vui lòng liên hệ quản trị viên cơ sở.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
