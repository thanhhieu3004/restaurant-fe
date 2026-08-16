import React from 'react';
import {
  ShieldAlert,
  ArrowLeft,
  Lock,
  Server,
  FileCode,
} from 'lucide-react';
import type { NavigationTab } from '../../types/navigation';
import { useAuth } from '../../context/AuthContext';
import {
  TAB_PERMISSIONS,
  getBackendRulesForTab,
  getDefaultTabForRole,
} from '../../utils/rbac';

interface AccessDeniedViewProps {
  attemptedTab: NavigationTab;
  onNavigateTab: (tab: NavigationTab) => void;
  onOpenInspector?: () => void;
}

export const AccessDeniedView: React.FC<AccessDeniedViewProps> = ({
  attemptedTab,
  onNavigateTab,
  onOpenInspector,
}) => {
  const { user } = useAuth();
  const requiredRoles = TAB_PERMISSIONS[attemptedTab] || [];
  const backendRules = getBackendRulesForTab(attemptedTab);
  const defaultTab = user?.role ? getDefaultTabForRole(user.role) : 'overview';

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-6 animate-fadeIn">
      {/* 403 Banner Box */}
      <div className="bg-white rounded-2xl border border-rose-200/80 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-100 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-6 h-6" />
          </div>

          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 text-xs font-bold border border-rose-200">
              <Lock className="w-3.5 h-3.5" />
              <span>HTTP 403 Forbidden - Truy cập bị từ chối</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              Bạn không có quyền truy cập phân hệ này
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Tài khoản hiện tại của bạn có vai trò là{' '}
              <span className="font-bold text-slate-800 font-mono px-1.5 py-0.5 bg-slate-100 rounded border">
                {user?.role || 'Chưa xác định'}
              </span>
              . Phân hệ <span className="font-bold text-slate-800">"{attemptedTab}"</span> yêu cầu một trong các vai trò:
            </p>
          </div>
        </div>

        {/* Required Roles Pills */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-600 mr-2">
            Vai trò được phép (Required Roles):
          </span>
          {requiredRoles.map((role) => (
            <span
              key={role}
              className="px-3 py-1 rounded-lg text-xs font-bold font-mono bg-purple-100 text-purple-900 border border-purple-200 shadow-2xs"
            >
              ROLE_{role}
            </span>
          ))}
        </div>

        {/* Backend Alignment Explanatory Box */}
        {backendRules.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Server className="w-4 h-4 text-blue-600" />
              <span>Khớp với quy tắc bảo mật Backend (role-api.md):</span>
            </h4>
            <div className="space-y-2">
              {backendRules.map((rule, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-slate-900 text-slate-200 rounded-xl font-mono text-xs border border-slate-800 space-y-1"
                >
                  <div className="text-emerald-400 font-bold">{rule.springSecurityMatcher}</div>
                  <p className="text-[11px] text-slate-400 font-sans">{rule.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions Bar */}
        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigateTab(defaultTab)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#5C534E] hover:bg-[#4A433F] text-white font-bold text-xs transition-all shadow-sm cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay về trang chính của bạn ({defaultTab})</span>
          </button>

          {onOpenInspector && (
            <button
              type="button"
              onClick={onOpenInspector}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs transition-all cursor-pointer shadow-2xs"
            >
              <FileCode className="w-4 h-4 text-slate-500" />
              <span>Xem Payload access_token & Bảng phân quyền</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
