import React from 'react';
import {
  X,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  KeyRound,
  Info,
} from 'lucide-react';
import { ROLE_PERMISSIONS_MATRIX, ROLE_META } from '../../types/staff';

interface RolePermissionsMatrixModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RolePermissionsMatrixModal: React.FC<RolePermissionsMatrixModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto animate-fadeIn">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl my-8 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-600/30 border border-purple-400/30 flex items-center justify-center text-purple-300">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 text-[10px] font-bold border border-purple-500/30">
                <KeyRound className="w-3 h-3" />
                <span>Keycloak RBAC Mapping</span>
              </div>
              <h3 className="text-base font-bold text-white">
                Bảng phân quyền Keycloak Client Roles (ADMIN, KITCHEN, WAITER)
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Keycloak Role Cards Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(['ADMIN', 'KITCHEN', 'WAITER'] as const).map((rKey) => {
              const meta = ROLE_META[rKey];
              return (
                <div
                  key={rKey}
                  className={`p-4 rounded-xl border ${meta.borderColor} bg-slate-50/70 space-y-2`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold border ${meta.badgeBg}`}>
                      {rKey}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">Client Role</span>
                  </div>
                  <p className="text-xs font-semibold text-slate-800">{meta.label}</p>
                  <p className="text-[11px] text-slate-500 leading-relaxed">{meta.description}</p>
                </div>
              );
            })}
          </div>

          {/* Matrix Table */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Phân hệ chức năng</th>
                    <th className="py-3 px-4">Mô tả thẩm quyền</th>
                    <th className="py-3 px-4 text-center w-28 bg-purple-50 text-purple-900 border-l border-slate-200">
                      ADMIN
                    </th>
                    <th className="py-3 px-4 text-center w-28 bg-amber-50 text-amber-900 border-l border-slate-200">
                      KITCHEN
                    </th>
                    <th className="py-3 px-4 text-center w-28 bg-emerald-50 text-emerald-900 border-l border-slate-200">
                      WAITER
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                  {ROLE_PERMISSIONS_MATRIX.map((perm, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900">{perm.module}</td>
                      <td className="py-3 px-4 text-slate-500">{perm.description}</td>

                      {/* ADMIN */}
                      <td className="py-3 px-4 text-center border-l border-slate-100 bg-purple-50/30">
                        {perm.ADMIN ? (
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-purple-100 text-purple-700 mx-auto">
                            <CheckCircle2 className="w-4 h-4" />
                          </span>
                        ) : (
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-slate-300 mx-auto">
                            <XCircle className="w-4 h-4" />
                          </span>
                        )}
                      </td>

                      {/* KITCHEN */}
                      <td className="py-3 px-4 text-center border-l border-slate-100 bg-amber-50/30">
                        {perm.KITCHEN ? (
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-100 text-amber-700 mx-auto">
                            <CheckCircle2 className="w-4 h-4" />
                          </span>
                        ) : (
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-slate-300 mx-auto">
                            <XCircle className="w-4 h-4" />
                          </span>
                        )}
                      </td>

                      {/* WAITER */}
                      <td className="py-3 px-4 text-center border-l border-slate-100 bg-emerald-50/30">
                        {perm.WAITER ? (
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 mx-auto">
                            <CheckCircle2 className="w-4 h-4" />
                          </span>
                        ) : (
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-slate-300 mx-auto">
                            <XCircle className="w-4 h-4" />
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-blue-50/80 border border-blue-200 text-xs text-blue-900 space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              <Info className="w-4 h-4 text-blue-600" />
              <span>Ghi chú tích hợp Backend Keycloak Spring Boot / Express:</span>
            </p>
            <p className="text-slate-600 leading-relaxed">
              Các role này được đồng bộ trực tiếp từ Keycloak Client Scope (`resource_access.restaurant-backend-app.roles`).
              Trong backend API, sử dụng `@PreAuthorize("hasRole('ADMIN')")` hoặc `@PreAuthorize("hasAnyRole('ADMIN', 'WAITER')")` để kiểm soát các endpoint tương ứng.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-semibold text-xs cursor-pointer transition-all"
          >
            Đóng cửa sổ
          </button>
        </div>
      </div>
    </div>
  );
};
