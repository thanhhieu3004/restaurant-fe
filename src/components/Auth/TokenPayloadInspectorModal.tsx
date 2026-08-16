import React, { useState, useEffect } from 'react';
import {
  Shield,
  KeyRound,
  Clock,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  Code2,
  Lock,
  X,
  Server,
  Layers,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { BACKEND_SECURITY_RULES, TAB_PERMISSIONS, canAccessTab } from '../../utils/rbac';
import type { NavigationTab } from '../../types/navigation';

interface TokenPayloadInspectorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TokenPayloadInspectorModal: React.FC<TokenPayloadInspectorModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { user, token, tokenPayload, refreshTokenString, refreshTokenExpiresAt, refreshTokenPayload } = useAuth();
  const [activeView, setActiveView] = useState<'claims' | 'routes' | 'backend' | 'raw'>('claims');
  const [copied, setCopied] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(Date.now());

  // Update countdown clock every second when modal is open
  useEffect(() => {
    if (!isOpen) return;
    const interval = setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopyRaw = () => {
    const exportData = {
      accessTokenPayload: tokenPayload,
      refreshTokenPayload: refreshTokenPayload,
      refreshTokenExpiresAt: refreshTokenExpiresAt ? new Date(refreshTokenExpiresAt).toISOString() : null,
    };
    navigator.clipboard.writeText(JSON.stringify(exportData, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const calculateExpiresIn = () => {
    if (!tokenPayload?.exp) return 'Không xác định';
    const diff = tokenPayload.exp * 1000 - currentTime;
    if (diff <= 0) return 'Đã hết hạn (Expired)';
    const minutes = Math.floor(diff / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    return `${minutes} phút ${seconds} giây`;
  };

  const calculateRefreshTokenExpiresIn = () => {
    if (!refreshTokenExpiresAt) {
      if (refreshTokenPayload?.exp) {
        const diff = refreshTokenPayload.exp * 1000 - currentTime;
        if (diff <= 0) return 'Đã hết hạn (Sẽ tự động logout)';
        const minutes = Math.floor(diff / 60000);
        const seconds = Math.floor((diff % 60000) / 1000);
        return `${minutes}m ${seconds}s`;
      }
      return 'Không giới hạn';
    }
    const diff = refreshTokenExpiresAt - currentTime;
    if (diff <= 0) return 'Đã hết hạn (Tự động đăng xuất)';
    const hours = Math.floor(diff / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    if (hours > 0) {
      return `${hours} giờ ${minutes} phút ${seconds} giây`;
    }
    return `${minutes} phút ${seconds} giây`;
  };

  const allTabs: NavigationTab[] = [
    'overview',
    'restaurants',
    'floors',
    'tables',
    'reservations',
    'categories',
    'foods',
    'combos',
    'orders',
    'kitchen',
    'customers',
    'staff',
    'settings',
  ];

  const tabLabels: Record<NavigationTab, string> = {
    overview: 'Tổng quan nhà hàng',
    restaurants: 'Danh sách Nhà hàng & Cơ sở',
    floors: 'Quản lý Tầng & Khu vực',
    tables: 'Sơ đồ Bàn ăn & Trạng thái',
    reservations: 'Quản lý Lịch đặt bàn',
    categories: 'Danh mục Món ăn',
    foods: 'Danh sách Món ăn',
    combos: 'Quản lý Combo & Chi tiết Combo',
    orders: 'Danh sách Đơn gọi món (POS)',
    kitchen: 'Điều phối Bếp nấu KDS',
    customers: 'Quản lý Khách hàng',
    staff: 'Quản lý Nhân sự & Phân quyền',
    settings: 'Cấu hình Hệ thống',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-[#FAF7F5] border border-[#DDD3CC] w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-white border-b border-[#EAE1DB] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#5C534E] text-white flex items-center justify-center shadow-md">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#2E2825] flex items-center gap-2">
                <span>Giải mã Payload access_token & Phân quyền Role</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EFE7E2] text-[#5C534E] border border-[#D9CECA]">
                  Keycloak JWT
                </span>
              </h2>
              <p className="text-xs text-[#7A6F69]">
                Chi tiết Payload Token, Realm Access Roles và đối soát Spring Security API
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8C7E77] hover:text-[#2E2825] hover:bg-[#F2ECE7] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* View Switcher Tabs */}
        <div className="px-6 pt-3 bg-white border-b border-[#EAE1DB] flex gap-2 shrink-0 overflow-x-auto">
          {[
            { id: 'claims', label: '1. Payload Claims & Role', icon: Shield },
            { id: 'routes', label: '2. Phân quyền Route FE', icon: Layers },
            { id: 'backend', label: '3. Khớp Security role-api.md', icon: Server },
            { id: 'raw', label: '4. Raw JSON Payload', icon: Code2 },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveView(tab.id as any)}
                className={`pb-3 px-3 text-xs font-bold border-b-2 transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'border-[#5C534E] text-[#5C534E]'
                    : 'border-transparent text-[#7F746E] hover:text-[#2E2825]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Modal Content Scroll Area */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* TAB 1: CLAIMS & USER ROLES */}
          {activeView === 'claims' && (
            <div className="space-y-5">
              {/* Quick Summary Banner */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl bg-white border border-[#E3D9D2] shadow-2xs">
                  <span className="text-[11px] font-semibold text-[#8C7E78] uppercase">
                    Role đã xác thực
                  </span>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="text-lg font-bold text-[#2E2825]">
                      {user?.role || 'N/A'}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                      Active
                    </span>
                  </div>
                  <p className="text-[11px] text-[#7A6E68] mt-1">{user?.title}</p>
                </div>

                <div className="p-4 rounded-xl bg-white border border-[#E3D9D2] shadow-2xs">
                  <span className="text-[11px] font-semibold text-[#8C7E78] uppercase">
                    Hạn Access Token (exp)
                  </span>
                  <div className="mt-1 flex items-center gap-1.5 text-amber-700 font-bold text-sm">
                    <Clock className="w-4 h-4 text-amber-600" />
                    <span>{calculateExpiresIn()}</span>
                  </div>
                  <p className="text-[11px] text-[#7A6E68] mt-1">
                    {tokenPayload?.exp
                      ? new Date(tokenPayload.exp * 1000).toLocaleTimeString('vi-VN')
                      : 'Không xác định'}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-white border border-[#E3D9D2] shadow-2xs">
                  <span className="text-[11px] font-semibold text-rose-700 uppercase">
                    Hạn Refresh (Tự Đăng Xuất)
                  </span>
                  <div className="mt-1 flex items-center gap-1.5 text-rose-700 font-bold text-sm">
                    <Clock className="w-4 h-4 text-rose-600" />
                    <span>{calculateRefreshTokenExpiresIn()}</span>
                  </div>
                  <p className="text-[11px] text-[#7A6E68] mt-1">
                    {refreshTokenExpiresAt
                      ? new Date(refreshTokenExpiresAt).toLocaleTimeString('vi-VN')
                      : 'Theo phiên Keycloak'}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-white border border-[#E3D9D2] shadow-2xs">
                  <span className="text-[11px] font-semibold text-[#8C7E78] uppercase">
                    Tài khoản & Subject (sub)
                  </span>
                  <p className="text-sm font-bold text-[#2E2825] mt-1 truncate">
                    {user?.username} ({user?.fullName})
                  </p>
                  <p className="text-[10px] text-[#8C7E78] font-mono truncate mt-1">
                    sub: {tokenPayload?.sub || 'N/A'}
                  </p>
                </div>
              </div>

              {/* Decoded Realm Roles & Resource Access */}
              <div className="bg-white p-5 rounded-xl border border-[#E3D9D2] shadow-2xs space-y-4">
                <h3 className="text-xs font-bold text-[#3B332F] uppercase tracking-wider flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[#5C534E]" />
                  <span>Các Roles giải mã từ payload.realm_access.roles:</span>
                </h3>

                <div className="flex flex-wrap gap-2">
                  {user?.allRealmRoles && user.allRealmRoles.length > 0 ? (
                    user.allRealmRoles.map((r) => {
                      const isMainRole = ['ADMIN', 'WAITER', 'KITCHEN'].includes(r.toUpperCase());
                      return (
                        <span
                          key={r}
                          className={`px-3 py-1 rounded-lg text-xs font-bold font-mono border flex items-center gap-1.5 ${
                            isMainRole
                              ? 'bg-[#5C534E] text-white border-[#4A433F] shadow-xs'
                              : 'bg-[#F5EFEB] text-[#6E635D] border-[#DDD3CD]'
                          }`}
                        >
                          {isMainRole && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />}
                          <span>{r}</span>
                        </span>
                      );
                    })
                  ) : (
                    <span className="text-xs text-rose-600 font-medium">
                      Không tìm thấy realm_access.roles trong token
                    </span>
                  )}
                </div>

                {/* Scope & Token Attributes */}
                <div className="pt-4 border-t border-[#EFE8E3] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[#8A7D76] font-semibold">Scope: </span>
                    <span className="font-mono text-[#3E3531]">
                      {tokenPayload?.scope || 'email profile'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#8A7D76] font-semibold">Issuer (iss): </span>
                    <span className="font-mono text-[#3E3531] truncate block">
                      {tokenPayload?.iss || 'http://localhost:8180/realms/restaurant-realm'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: FE ROUTE AUTHORIZATION */}
          {activeView === 'routes' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-white border border-[#E3D9D2] flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-[#2E2825]">
                    Kiểm tra phân quyền cho Vai trò:
                  </span>{' '}
                  <span className="font-bold text-[#5C534E] px-2 py-0.5 rounded bg-[#EFE7E2] ml-1">
                    {user?.role}
                  </span>
                </div>
                <span className="text-[#7F736D]">
                  Cập nhật thời gian thực theo cấu hình navigationConfig & RBAC
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {allTabs.map((tab) => {
                  const allowed = canAccessTab(tab, user?.role);
                  const allowedRoles = TAB_PERMISSIONS[tab] || [];
                  return (
                    <div
                      key={tab}
                      className={`p-4 rounded-xl border transition-all ${
                        allowed
                          ? 'bg-white border-[#D6CABE] shadow-2xs'
                          : 'bg-[#F5F1EE]/60 border-[#E8E0DA] opacity-75'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <p className="text-xs font-bold text-[#2E2825]">{tabLabels[tab]}</p>
                          <p className="text-[11px] font-mono text-[#8C7E78]">tab: {tab}</p>
                        </div>
                        {allowed ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1 shrink-0">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>Được truy cập</span>
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200 flex items-center gap-1 shrink-0">
                            <XCircle className="w-3 h-3 text-rose-600" />
                            <span>Bị chặn (403)</span>
                          </span>
                        )}
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-[#EFE8E3] flex items-center justify-between text-[11px]">
                        <span className="text-[#8C7E78]">Roles yêu cầu:</span>
                        <div className="flex gap-1">
                          {allowedRoles.map((r) => (
                            <span
                              key={r}
                              className={`px-1.5 py-0.5 rounded font-mono font-bold text-[10px] ${
                                r === user?.role
                                  ? 'bg-[#5C534E] text-white'
                                  : 'bg-[#EFE8E3] text-[#7A6F69]'
                              }`}
                            >
                              {r}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: MATCHING ROLE-API.MD SPEC */}
          {activeView === 'backend' && (
            <div className="space-y-4">
              <div className="bg-[#2E2825] text-[#D7CCC4] p-4 rounded-xl text-xs space-y-2 border border-[#4A423D]">
                <p className="font-bold text-white flex items-center gap-2">
                  <Server className="w-4 h-4 text-[#C9B8AD]" />
                  <span>Đối chiếu cấu hình Spring Security WebFilterChain trong role-api.md</span>
                </p>
                <p className="text-[11px] text-[#AFA39B]">
                  Dưới đây là danh sách pathMatchers tại Backend Gateway & Service. Logic điều hướng FE đã được đồng bộ chuẩn xác với cấu hình này.
                </p>
              </div>

              <div className="space-y-3">
                {BACKEND_SECURITY_RULES.map((rule, idx) => {
                  let isUserPermitted = false;
                  if (rule.roles === 'permitAll') {
                    isUserPermitted = true;
                  } else if (user?.role && rule.roles.includes(user.role)) {
                    isUserPermitted = true;
                  }

                  return (
                    <div
                      key={idx}
                      className={`p-4 rounded-xl border transition-all ${
                        isUserPermitted
                          ? 'bg-white border-[#D6CABE] shadow-2xs'
                          : 'bg-[#F6F2EF] border-[#E8E0DA]'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                                rule.method === 'GET'
                                  ? 'bg-blue-100 text-blue-800'
                                  : rule.method === 'POST'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-[#EFE7E2] text-[#5C534E]'
                              }`}
                            >
                              {rule.method || 'ALL'}
                            </span>
                            <span className="font-mono font-bold text-xs text-[#2E2825]">
                              {rule.path}
                            </span>
                          </div>
                          <p className="text-xs text-[#6F645E]">{rule.description}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {isUserPermitted ? (
                            <span className="px-2 py-1 rounded-lg text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" />
                              <span>Cho phép Role {user?.role}</span>
                            </span>
                          ) : (
                            <span className="px-2 py-1 rounded-lg text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-200 flex items-center gap-1">
                              <Lock className="w-3.5 h-3.5" />
                              <span>Chặn Role {user?.role}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-2.5 pt-2 border-t border-[#F0E9E4] flex items-center justify-between">
                        <code className="text-[10px] font-mono text-[#7F746E]">
                          {rule.springSecurityMatcher}
                        </code>
                        <span className="text-[10px] font-medium text-[#8C7E78]">
                          Roles: {Array.isArray(rule.roles) ? rule.roles.join(', ') : rule.roles}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: RAW JSON PAYLOAD */}
          {activeView === 'raw' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#3B332F]">
                  Dữ liệu giải mã Base64 JWT (Access & Refresh Token Payloads)
                </span>
                <button
                  type="button"
                  onClick={handleCopyRaw}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-[#EFE8E3] border border-[#DDD2CB] text-xs font-semibold text-[#5C534E] transition-all cursor-pointer shadow-2xs"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Đã sao chép!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#7A6F69]" />
                      <span>Sao chép JSON</span>
                    </>
                  )}
                </button>
              </div>

              <div>
                <span className="text-[11px] font-bold text-[#5C534E] uppercase tracking-wider block mb-1.5">
                  1. Access Token Payload (Mã truy cập)
                </span>
                <pre className="p-4 rounded-xl bg-[#26201D] text-[#E5DCD6] font-mono text-xs overflow-x-auto border border-[#443B35] leading-relaxed shadow-inner">
                  {tokenPayload
                    ? JSON.stringify(tokenPayload, null, 2)
                    : '// Không tìm thấy payload hợp lệ'}
                </pre>
              </div>

              {refreshTokenPayload && (
                <div>
                  <span className="text-[11px] font-bold text-rose-700 uppercase tracking-wider block mb-1.5">
                    2. Refresh Token Payload (Mã làm mới & Tự động đăng xuất)
                  </span>
                  <pre className="p-4 rounded-xl bg-[#26201D] text-[#F3D5D5] font-mono text-xs overflow-x-auto border border-[#5C3636] leading-relaxed shadow-inner">
                    {JSON.stringify(refreshTokenPayload, null, 2)}
                  </pre>
                </div>
              )}

              {token && (
                <div className="pt-3 border-t border-[#EAE1DB] space-y-1.5">
                  <span className="text-xs font-bold text-[#5C534E]">
                    Raw Bearer access_token:
                  </span>
                  <div className="p-3 bg-white rounded-lg border border-[#DDD3CD] text-[11px] font-mono text-[#6E635D] break-all max-h-24 overflow-y-auto">
                    {token}
                  </div>
                </div>
              )}

              {refreshTokenString && (
                <div className="pt-2 space-y-1.5">
                  <span className="text-xs font-bold text-rose-800">
                    Raw refresh_token:
                  </span>
                  <div className="p-3 bg-white rounded-lg border border-rose-200 text-[11px] font-mono text-rose-900 break-all max-h-24 overflow-y-auto">
                    {refreshTokenString}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 bg-white border-t border-[#EAE1DB] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-xs text-[#7F746E]">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Logic giải mã và phân quyền FE đã kích hoạt thành công</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#5C534E] hover:bg-[#473F3B] text-white font-bold text-xs transition-colors cursor-pointer shadow-xs"
          >
            Đóng bảng phân quyền
          </button>
        </div>
      </div>
    </div>
  );
};
