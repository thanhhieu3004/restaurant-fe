import React, { useState, useEffect } from 'react';
import { X, Award, Plus, Minus, FileText, AlertCircle } from 'lucide-react';
import { useCustomer } from '../../context/CustomerContext';
import type { Customer } from '../../types/customer';
import { getMembershipTier } from '../../types/customer';

interface AdjustPointsModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: Customer | null;
}

export const AdjustPointsModal: React.FC<AdjustPointsModalProps> = ({
  isOpen,
  onClose,
  customer,
}) => {
  const { getLoyaltyPoints, adjustLoyaltyPoints } = useCustomer();

  const [mode, setMode] = useState<'ADD' | 'SUBTRACT'>('ADD');
  const [pointsAmount, setPointsAmount] = useState<number>(100);
  const [reason, setReason] = useState<string>('Tích điểm từ hóa đơn nhà hàng');
  const [errorMsg, setErrorMsg] = useState<string>('');

  const currentPoints = customer ? getLoyaltyPoints(customer.id) : 0;
  const currentTier = getMembershipTier(currentPoints);

  useEffect(() => {
    if (isOpen) {
      setMode('ADD');
      setPointsAmount(100);
      setReason('Tích điểm từ hóa đơn mua hàng');
      setErrorMsg('');
    }
  }, [isOpen]);

  if (!isOpen || !customer) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (pointsAmount <= 0) {
      setErrorMsg('Số điểm điều chỉnh phải lớn hơn 0.');
      return;
    }

    if (!reason.trim()) {
      setErrorMsg('Vui lòng nhập lý do cộng / trừ điểm.');
      return;
    }

    const delta = mode === 'ADD' ? pointsAmount : -pointsAmount;

    if (mode === 'SUBTRACT' && pointsAmount > currentPoints) {
      setErrorMsg(`Số điểm muốn trừ (${pointsAmount} điểm) vượt quá điểm hiện có (${currentPoints} điểm).`);
      return;
    }

    adjustLoyaltyPoints(customer.id, delta, reason.trim());
    onClose();
  };

  const presetReasons =
    mode === 'ADD'
      ? [
          'Tích điểm từ hóa đơn nhà hàng',
          'Thưởng sinh nhật khách hàng',
          'Khuyến mãi sự kiện tháng',
          'Bù điểm dịch vụ',
        ]
      : [
          'Đổi voucher giảm giá 50.000đ',
          'Đổi voucher giảm giá 100.000đ',
          'Đổi quà tặng món ăn đặc biệt',
          'Khách hàng quy đổi điểm thưởng',
        ];

  const previewPoints =
    mode === 'ADD'
      ? currentPoints + (pointsAmount || 0)
      : Math.max(0, currentPoints - (pointsAmount || 0));
  const previewTier = getMembershipTier(previewPoints);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="fixed inset-0"
        onClick={onClose}
      />

      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-10 flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-amber-50 to-orange-50 border-b border-amber-200/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold shadow-xs">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Tích & Đổi Điểm Thưởng
              </h3>
              <p className="text-xs text-amber-800 font-medium">
                LoyaltyPointEntity • {customer.fullName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-white/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Current Status Card */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Điểm hiện tại
              </p>
              <p className="text-2xl font-extrabold text-slate-900 tracking-tight font-mono">
                {currentPoints.toLocaleString('vi-VN')}{' '}
                <span className="text-xs font-semibold text-slate-500">pts</span>
              </p>
            </div>

            <div className="text-right">
              <span className={`inline-block px-2.5 py-1 rounded-lg text-xs font-bold ${currentTier.badgeBg}`}>
                {currentTier.tier}
              </span>
              <p className="text-[11px] text-slate-500 mt-1">SĐT: {customer.phone}</p>
            </div>
          </div>

          {/* Mode Switcher */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Thao tác điểm</label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setMode('ADD');
                  setReason('Tích điểm từ hóa đơn nhà hàng');
                }}
                className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  mode === 'ADD'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Cộng điểm (+)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('SUBTRACT');
                  setReason('Đổi voucher giảm giá 50.000đ');
                }}
                className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  mode === 'SUBTRACT'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Minus className="w-3.5 h-3.5" />
                <span>Đổi / Trừ điểm (-)</span>
              </button>
            </div>
          </div>

          {/* Points Amount */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {mode === 'ADD' ? 'Số điểm muốn cộng' : 'Số điểm muốn trừ'}
            </label>
            <input
              type="number"
              min="1"
              step="10"
              value={pointsAmount || ''}
              onChange={(e) => setPointsAmount(Math.max(0, Number(e.target.value)))}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              required
            />

            {/* Quick Amount Pills */}
            <div className="flex items-center gap-1.5 mt-2 overflow-x-auto py-0.5">
              {[50, 100, 200, 500, 1000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setPointsAmount(amt)}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-mono font-bold rounded-lg transition-colors cursor-pointer shrink-0"
                >
                  +{amt}
                </button>
              ))}
            </div>
          </div>

          {/* Reason Input & Presets */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-blue-600" />
              <span>Lý do điều chỉnh <span className="text-rose-500">*</span></span>
            </label>
            <input
              type="text"
              placeholder="VD: Tích điểm hóa đơn #1001..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              required
            />

            <div className="flex flex-wrap gap-1.5 mt-2">
              {presetReasons.map((pr, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setReason(pr)}
                  className="text-[10px] px-2 py-0.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-md font-medium transition-colors cursor-pointer"
                >
                  {pr}
                </button>
              ))}
            </div>
          </div>

          {/* Preview After Adjustment */}
          <div className="p-3 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-xs flex items-center justify-between">
            <span className="text-slate-500 font-medium">Sau khi cập nhật:</span>
            <div className="text-right">
              <span className="font-bold text-slate-900 font-mono">
                {previewPoints.toLocaleString('vi-VN')} pts
              </span>{' '}
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${previewTier.badgeBg}`}>
                {previewTier.tier}
              </span>
            </div>
          </div>

          {/* Submit */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className={`px-5 py-2 rounded-xl text-white font-semibold text-xs transition-all shadow-sm cursor-pointer ${
                mode === 'ADD'
                  ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20'
                  : 'bg-rose-600 hover:bg-rose-700 shadow-rose-500/20'
              }`}
            >
              Xác Nhận {mode === 'ADD' ? 'Cộng Điểm' : 'Đổi Điểm'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
