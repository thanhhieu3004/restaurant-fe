import React, { useState, useEffect } from 'react';
import { X, Edit, RefreshCw, AlertCircle, Info, Sparkles } from 'lucide-react';
import type { TableEntity, Floor } from '../../types/restaurant';
import { useRestaurant } from '../../context/RestaurantContext';

interface EditTableModalProps {
  table: TableEntity;
  floors?: Floor[];
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const EditTableModal: React.FC<EditTableModalProps> = ({
  table,
  floors = [],
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { updateTable } = useRestaurant();

  const [maxPerson, setMaxPerson] = useState<number>(table.maxPerson || 4);
  const [qrCode, setQrCode] = useState<string>(table.qrCode || '');

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (table) {
      setMaxPerson(table.maxPerson || 4);
      setQrCode(table.qrCode || '');
      setError(null);
    }
  }, [table]);

  if (!isOpen) return null;

  const currentFloor = floors.find((f) => f.id === table.floorId);
  const tableDisplayNumber = table.index !== undefined ? `Bàn ${table.index}` : (table.tableNumber || `Bàn #${table.id}`);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!maxPerson || maxPerson < 1) {
      setError('Sức chứa (maxPerson) tối thiểu 1 người');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    // TableUpdateRequest according to table-api.md: { tableId, maxPerson, qrCode }
    const result = await updateTable({
      tableId: table.id,
      maxPerson: maxPerson,
      qrCode: qrCode.trim() ? qrCode.trim() : undefined,
    });

    setIsSubmitting(false);

    if (result.success) {
      onSuccess?.();
      onClose();
    } else {
      setError(result.message || 'Không thể cập nhật bàn ăn. Vui lòng thử lại.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-600/30 text-blue-400 flex items-center justify-center">
              <Edit className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base">Cập Nhật Bàn Ăn ({tableDisplayNumber})</h3>
              <p className="text-[10px] text-slate-400">PUT /restaurant/api/table (TableUpdateRequest)</p>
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Table Meta Info Card */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 text-xs">
            <div className="flex items-center justify-between text-slate-600">
              <span className="flex items-center gap-1 font-medium">
                <Info className="w-3.5 h-3.5 text-blue-500" />
                Mã Bàn (tableId):
              </span>
              <span className="font-bold text-slate-900">#{table.id}</span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>Chỉ số bàn (index):</span>
              <span className="font-bold text-slate-900">{table.index ?? table.tableNumber ?? '--'}</span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>Tầng (floorId):</span>
              <span className="font-bold text-slate-900">
                {currentFloor ? `${currentFloor.name || `Tầng ${currentFloor.index}`} (#${currentFloor.id})` : `#${table.floorId}`}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>Trạng thái (status):</span>
              <span className="font-bold text-slate-800 uppercase px-1.5 py-0.5 rounded bg-slate-200 text-[10px]">
                {table.status}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Sức chứa tối đa (maxPerson) *
            </label>
            <input
              type="number"
              min="1"
              max="100"
              required
              value={maxPerson}
              onChange={(e) => setMaxPerson(parseInt(e.target.value, 10) || 1)}
              className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              placeholder="Nhập số người tối đa..."
            />
            <p className="text-[10px] text-slate-500 mt-1">Số lượng khách tối đa được phục vụ tại bàn này.</p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-slate-700">
                Mã QR Code (qrCode)
              </label>
              <button
                type="button"
                onClick={() => setQrCode(`TABLE-${table.floorId || 1}-${table.index ?? table.tableNumber ?? table.id}`)}
                className="text-[11px] text-blue-600 hover:text-blue-800 font-semibold cursor-pointer inline-flex items-center gap-1"
                title="Khôi phục mã QR tự động mặc định"
              >
                <Sparkles className="w-3 h-3 text-blue-500" />
                <span>Tạo tự động</span>
              </button>
            </div>
            <input
              type="text"
              value={qrCode}
              onChange={(e) => setQrCode(e.target.value)}
              className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
              placeholder="Nhập mã QR code..."
            />
            <p className="text-[10px] text-slate-500 mt-1">Chuỗi QR Code duy nhất dùng định danh bàn khi quét.</p>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-100 cursor-pointer disabled:opacity-50"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-sm cursor-pointer disabled:opacity-50"
            >
              {isSubmitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
              <span>{isSubmitting ? 'Đang lưu...' : 'Lưu thay đổi'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
