import React, { useState } from 'react';
import { QrCode, Search, X, Layers, Store, Loader2, AlertCircle } from 'lucide-react';
import type { TableDto } from '../../services/tableApi';
import { useRestaurant } from '../../context/RestaurantContext';

interface QrCodeLookupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTable?: (tableDto: TableDto) => void;
}

export const QrCodeLookupModal: React.FC<QrCodeLookupModalProps> = ({
  isOpen,
  onClose,
  onSelectTable,
}) => {
  const { findTableByQrCode } = useRestaurant();
  const [qrCodeInput, setQrCodeInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<TableDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrCodeInput.trim()) {
      setError('Vui lòng nhập chuỗi mã QR');
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await findTableByQrCode(qrCodeInput.trim());
      if (data) {
        setResult(data);
      } else {
        setError(`Không tìm thấy thông tin bàn khớp với mã QR '${qrCodeInput.trim()}'`);
      }
    } catch (err: any) {
      console.error('Lỗi khi tra cứu mã QR:', err);
      setError(err?.message || 'Không tìm thấy thông tin bàn ăn khớp với mã QR này');
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'EMPTY':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">Trống (EMPTY)</span>;
      case 'OCCUPIED':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-rose-50 text-rose-700 border border-rose-200">Đang phục vụ (OCCUPIED)</span>;
      case 'RESERVED':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-50 text-amber-700 border border-amber-200">Đã đặt trước (RESERVED)</span>;
      case 'DIRTY':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-purple-50 text-purple-700 border border-purple-200">Cần dọn (DIRTY)</span>;
      case 'BLOCKED':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-slate-100 text-slate-700 border border-slate-300">Tạm khóa (BLOCKED)</span>;
      default:
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-slate-100 text-slate-600">{status || '—'}</span>;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
              <QrCode className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base leading-tight">Tra Cứu Bàn Bằng Mã QR</h3>
              <p className="text-xs text-slate-400">GET /restaurant/api/table/qrCode/{'{qrCode}'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Form */}
          <form onSubmit={handleSearch} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Chuỗi mã QR (qrCode)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: table-1-B01 hoặc chuỗi UUID/QR..."
                  value={qrCodeInput}
                  onChange={(e) => setQrCodeInput(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isLoading}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Search className="w-4 h-4" />
                      <span>Tra cứu</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>

          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-semibold flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Không tìm thấy dữ liệu</p>
                <p className="text-slate-600 font-normal mt-0.5">{error}</p>
              </div>
            </div>
          )}

          {result && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 animate-in fade-in">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-lg">
                    {result.index !== undefined ? result.index : (result.tableNumber || result.id)}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">
                      {result.index !== undefined ? `Bàn ${result.index}` : `Bàn ${result.tableNumber || result.id}`}
                    </h4>
                    <p className="text-xs text-slate-500">ID hệ thống: #{result.id}</p>
                  </div>
                </div>
                {getStatusBadge(result.status)}
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 bg-white rounded-lg border border-slate-200 space-y-0.5">
                  <span className="text-slate-400 text-[11px] font-semibold uppercase flex items-center gap-1">
                    <Store className="w-3.5 h-3.5 text-indigo-600" />
                    Nhà hàng
                  </span>
                  <p className="font-bold text-slate-800">{result.restaurantName || `ID #${result.restaurantId}`}</p>
                  {result.restaurantAddress && (
                    <p className="text-[11px] text-slate-500 truncate">{result.restaurantAddress}</p>
                  )}
                </div>

                <div className="p-2.5 bg-white rounded-lg border border-slate-200 space-y-0.5">
                  <span className="text-slate-400 text-[11px] font-semibold uppercase flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5 text-indigo-600" />
                    Tầng / Lầu
                  </span>
                  <p className="font-bold text-slate-800">
                    {result.floorIndex ? `Tầng ${result.floorIndex}` : `Tầng ID #${result.floorId}`}
                  </p>
                  <p className="text-[11px] text-slate-500">Sức chứa: {result.maxPerson} khách</p>
                </div>
              </div>

              <div className="p-2.5 bg-white rounded-lg border border-slate-200 space-y-1 text-xs">
                <span className="text-slate-400 text-[11px] font-semibold uppercase flex items-center gap-1">
                  <QrCode className="w-3.5 h-3.5 text-indigo-600" />
                  Mã QR định danh
                </span>
                <p className="font-mono text-xs bg-slate-100 p-1.5 rounded text-slate-700 break-all">
                  {result.qrCode}
                </p>
              </div>

              {onSelectTable && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectTable(result);
                    onClose();
                  }}
                  className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  Chọn bàn này
                </button>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
