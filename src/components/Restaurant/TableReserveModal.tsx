import React, { useState } from 'react';
import { X, Calendar, User, Phone, Users, Store, Layers, Table2, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import type { TableEntity, Floor, RestaurantEntity } from '../../types/restaurant';
import { useRestaurant } from '../../context/RestaurantContext';

interface TableReserveModalProps {
  table: TableEntity;
  restaurant?: RestaurantEntity;
  floor?: Floor;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const TableReserveModal: React.FC<TableReserveModalProps> = ({
  table,
  restaurant,
  floor,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { reserveTable } = useRestaurant();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [numberOfGuests, setNumberOfGuests] = useState(table.maxPerson || 2);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!customerName.trim()) {
      setError('Vui lòng nhập họ tên khách hàng');
      return;
    }
    if (!customerPhone.trim()) {
      setError('Vui lòng nhập số điện thoại');
      return;
    }
    if (numberOfGuests <= 0) {
      setError('Số lượng khách phải lớn hơn 0');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await reserveTable({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        restaurantId: restaurant?.id || table.restaurantId || 1,
        floorId: table.floorId,
        tableId: table.id,
        numberOfGuests: Number(numberOfGuests),
      });

      if (res.success) {
        setSuccessMsg(res.message || 'Đặt bàn thành công!');
        setTimeout(() => {
          onSuccess?.();
          onClose();
        }, 1200);
      } else {
        setError(res.message || 'Không thể đặt bàn. Vui lòng thử lại.');
      }
    } catch (err: any) {
      setError(err?.message || 'Đã xảy ra lỗi khi đặt bàn');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base leading-tight">Đặt Bàn Trước (Reserve Table)</h3>
              <p className="text-xs text-slate-400">POST /restaurant/api/table/reserve</p>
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

        {/* Table summary card */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-slate-700 font-bold">
            <Table2 className="w-4 h-4 text-amber-600" />
            <span>{table.index !== undefined ? `Bàn ${table.index}` : `Bàn #${table.tableNumber || table.id}`}</span>
            <span className="font-normal text-slate-500">(ID: #{table.id})</span>
          </div>
          <div className="flex items-center gap-3 text-slate-500">
            <span className="flex items-center gap-1">
              <Layers className="w-3.5 h-3.5" />
              {floor?.name || `Tầng ${floor?.index || table.floorId}`}
            </span>
            <span className="flex items-center gap-1">
              <Store className="w-3.5 h-3.5" />
              {restaurant?.name || `Nhà hàng #${table.restaurantId || ''}`}
            </span>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Họ tên khách hàng (customerName) *
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Nguyễn Văn A"
                className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:ring-2 focus:ring-amber-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Số điện thoại khách hàng (customerPhone) *
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="0987654321"
                className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:ring-2 focus:ring-amber-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Số lượng khách (numberOfGuests) *
            </label>
            <div className="relative">
              <Users className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="number"
                min="1"
                max={table.maxPerson ? table.maxPerson + 4 : 20}
                required
                value={numberOfGuests}
                onChange={(e) => setNumberOfGuests(parseInt(e.target.value, 10) || 1)}
                className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:ring-2 focus:ring-amber-500 focus:bg-white focus:outline-none"
              />
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Sức chứa tiêu chuẩn của bàn: <strong>{table.maxPerson} khách</strong>
            </p>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-100 cursor-pointer disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs shadow-sm cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang đặt bàn...</span>
                </>
              ) : (
                <span>Xác nhận đặt bàn</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
