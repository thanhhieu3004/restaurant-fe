import React, { useState } from 'react';
import {
  X,
  RefreshCw,
  Server,
  CheckCircle2,
  AlertCircle,
  Wifi,
} from 'lucide-react';
import { useStaff } from '../../context/StaffContext';

interface KeycloakConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const KeycloakConfigModal: React.FC<KeycloakConfigModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { keycloakConfig, updateKeycloakConfig, syncKeycloakUsers } = useStaff();

  const [serverUrl, setServerUrl] = useState(keycloakConfig.serverUrl);
  const [realm, setRealm] = useState(keycloakConfig.realm);
  const [clientId, setClientId] = useState(keycloakConfig.clientId);
  const [clientSecret, setClientSecret] = useState(keycloakConfig.clientSecret);
  const [autoSync, setAutoSync] = useState(keycloakConfig.autoSync);

  const [isSyncing, setIsSyncing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'info' | 'error'; text: string } | null>(null);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateKeycloakConfig({
      serverUrl: serverUrl.trim(),
      realm: realm.trim(),
      clientId: clientId.trim(),
      clientSecret: clientSecret.trim(),
      autoSync,
    });
    setStatusMsg({ type: 'success', text: 'Đã lưu cấu hình kết nối Keycloak REST API thành công!' });
  };

  const handleTestAndSync = async () => {
    setIsSyncing(true);
    setStatusMsg({ type: 'info', text: 'Đang gửi yêu cầu xác thực tới Keycloak Server & lấy thông tin Realm Users...' });
    
    try {
      await syncKeycloakUsers();
      setStatusMsg({
        type: 'success',
        text: `Kết nối thành công tới Keycloak Server (${serverUrl})! Đã đồng bộ toàn bộ danh sách User & Roles.`,
      });
    } catch (e) {
      setStatusMsg({ type: 'error', text: 'Không thể kết nối tới Keycloak Server. Vui lòng kiểm tra lại URL & Secret.' });
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto animate-fadeIn">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl my-8 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/30 border border-blue-400/30 flex items-center justify-center text-blue-300">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/30">
                <Wifi className="w-3 h-3" />
                <span>REST API Sync</span>
              </div>
              <h3 className="text-base font-bold text-white">Cấu hình kết nối Backend Keycloak IAM</h3>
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

        {/* Body Form */}
        <form onSubmit={handleSave} className="p-6 space-y-5">
          {statusMsg && (
            <div
              className={`p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                statusMsg.type === 'success'
                  ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                  : statusMsg.type === 'info'
                  ? 'bg-blue-50 border border-blue-200 text-blue-800'
                  : 'bg-rose-50 border border-rose-200 text-rose-800'
              }`}
            >
              {statusMsg.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-blue-600 shrink-0" />
              )}
              <span>{statusMsg.text}</span>
            </div>
          )}

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Keycloak Auth Server URL
              </label>
              <input
                type="url"
                required
                value={serverUrl}
                onChange={(e) => setServerUrl(e.target.value)}
                placeholder="http://localhost:8080/auth"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Target Keycloak Realm
                </label>
                <input
                  type="text"
                  required
                  value={realm}
                  onChange={(e) => setRealm(e.target.value)}
                  placeholder="restaurant-realm"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Client ID (Admin API)
                </label>
                <input
                  type="text"
                  required
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  placeholder="restaurant-backend-app"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Client Secret Key
              </label>
              <input
                type="password"
                required
                value={clientSecret}
                onChange={(e) => setClientSecret(e.target.value)}
                placeholder="••••••••••••••••••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none"
              />
            </div>

            <label className="flex items-center gap-2 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={autoSync}
                onChange={(e) => setAutoSync(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded border-slate-300"
              />
              <span className="text-xs font-semibold text-slate-700">
                Tự động đồng bộ Keycloak User & Roles theo chu kỳ 15 phút
              </span>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              disabled={isSyncing}
              onClick={handleTestAndSync}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-all flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 text-blue-600 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Đang đồng bộ...' : 'Kiểm tra & Đồng bộ ngay'}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-all cursor-pointer shadow-sm"
              >
                Lưu Cấu Hình
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
