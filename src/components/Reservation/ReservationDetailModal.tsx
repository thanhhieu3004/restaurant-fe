import React, { useState, useEffect } from 'react';
import {
  X,
  User,
  Phone,
  Building2,
  Layers,
  Utensils,
  Clock,
  Calendar,
  Users,
  FileText,
  CheckCircle2,
  XCircle,
  BadgeCheck,
  AlertTriangle,
  AlertCircle,
  Loader2,
  Trash2,
} from 'lucide-react';
import type { Reservation, ReserveStatus } from '../../types/reservation';
import { useReservation } from '../../context/ReservationContext';
import { useRestaurant } from '../../context/RestaurantContext';

interface ReservationDetailModalProps {
  reservation: Reservation | null;
  isOpen: boolean;
  onClose: () => void;
}

export const ReservationDetailModal: React.FC<ReservationDetailModalProps> = ({
  reservation,
  isOpen,
  onClose,
}) => {
  const { checkinReservation, cancelReservation, getReservationById, deleteCheckedInReservations } = useReservation();
  const { restaurants, floors, tables } = useRestaurant();

  const [currentData, setCurrentData] = useState<Reservation | null>(reservation);
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Sync with prop and fetch latest fresh record via GET /api/reservation/{id}
  useEffect(() => {
    if (isOpen && reservation?.id) {
      setCurrentData(reservation);
      setIsLoading(true);
      setActionError(null);
      getReservationById(reservation.id)
        .then((fresh) => {
          setCurrentData(fresh);
        })
        .catch((err: any) => {
          // Keep currentData from prop if single get fails
          console.warn('Could not fetch single reservation by ID', err);
        })
        .finally(() => {
          setIsLoading(false);
        });
    }
  }, [isOpen, reservation, getReservationById]);

  if (!isOpen || !currentData) return null;

  const currentRestaurant = restaurants.find((r) => r.id === currentData.restaurantId);
  const currentFloor = floors.find((f) => f.id === currentData.floorId);
  const currentTable = tables.find((t) => t.id === currentData.tableId);

  const formatCheckinDate = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('vi-VN', {
        weekday: 'long',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });
    } catch {
      return isoStr;
    }
  };

  const formatCheckinTime = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      return d.toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoStr;
    }
  };

  const handleCheckIn = async () => {
    setIsProcessing(true);
    setActionError(null);
    try {
      const updated = await checkinReservation(currentData.id);
      setCurrentData(updated);
      onClose();
    } catch (err: any) {
      setActionError(err?.message || 'Lỗi khi check-in lịch đặt bàn');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCancelReservation = async () => {
    if (window.confirm('Bạn có chắc chắn muốn hủy lịch đặt bàn này không?')) {
      setIsProcessing(true);
      setActionError(null);
      try {
        const updated = await cancelReservation(currentData.id);
        setCurrentData(updated);
        onClose();
      } catch (err: any) {
        setActionError(err?.message || 'Lỗi khi hủy lịch đặt bàn');
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const handleDeleteCheckedIn = async () => {
    if (window.confirm(`Xác nhận xóa lịch đặt bàn đã check-in #${currentData.id}? Hành động này sẽ gọi API @DeleteMapping("/reserve/checkin").`)) {
      setIsProcessing(true);
      setActionError(null);
      try {
        await deleteCheckedInReservations([currentData.id]);
        onClose();
      } catch (err: any) {
        setActionError(err?.message || 'Lỗi khi xóa lịch đặt bàn đã check-in');
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const renderStatusBadge = (status: ReserveStatus) => {
    switch (status) {
      case 'CONFIRMED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            <span>ĐÃ XÁC NHẬN - CHỜ CHECK-IN</span>
          </span>
        );
      case 'CHECKED_IN':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>ĐÃ CHECK-IN (NHẬN BÀN)</span>
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold">
            <XCircle className="w-3.5 h-3.5 text-rose-600" />
            <span>ĐÃ HỦY ĐẶT BÀN</span>
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-2xl my-8 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold text-sm">
              #{currentData.id}
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">Chi Tiết Đặt Bàn #{currentData.id}</h2>
              <p className="text-xs text-slate-400">
                Tạo lúc: {currentData.createdAt ? new Date(currentData.createdAt).toLocaleString('vi-VN') : 'Mới'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {isLoading && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-700 flex items-center gap-2">
              <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
              <span>Đang đồng bộ dữ liệu chi tiết từ API...</span>
            </div>
          )}

          {actionError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{actionError}</span>
            </div>
          )}

          {/* Status Header Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                Trạng thái hiện tại
              </span>
              {renderStatusBadge(currentData.status)}
            </div>

            <div className="text-xs text-slate-500">
              Mã giao dịch API: <strong className="text-slate-800">#{currentData.id}</strong>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Customer Box */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-blue-600" />
                <span>Khách Hàng</span>
              </div>
              <div className="space-y-1.5">
                <p className="text-sm font-bold text-slate-900">{currentData.customerName}</p>
                <p className="text-xs text-slate-600 flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-medium">{currentData.customerPhone}</span>
                </p>
                <p className="text-xs text-slate-600 flex items-center gap-2">
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  <span>Số lượng: <strong className="text-slate-900">{currentData.numberOfGuests} khách</strong></span>
                </p>
              </div>
            </div>

            {/* Table & Location Box */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-blue-600" />
                <span>Vị Trí Đặt Bàn</span>
              </div>
              <div className="space-y-1.5 text-xs text-slate-600">
                <p className="flex items-center gap-2">
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-semibold text-slate-800">{currentRestaurant?.name || `Cơ sở #${currentData.restaurantId}`}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5 text-slate-400" />
                  <span>{currentFloor?.name || `Tầng #${currentData.floorId}`}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Utensils className="w-3.5 h-3.5 text-slate-400" />
                  <span>
                    Bàn: <strong className="text-blue-700 font-bold">Bàn {currentTable?.tableNumber || currentData.tableId}</strong> (Tối đa {currentTable?.maxPerson || '--'} người)
                  </span>
                </p>
              </div>
            </div>

            {/* Checkin Schedule Box */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-blue-600" />
                <span>Thời Gian Check-in</span>
              </div>
              <div className="space-y-1.5 text-xs text-slate-600">
                <p className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-semibold text-slate-900">{formatCheckinDate(currentData.checkin)}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-base font-bold text-blue-600">{formatCheckinTime(currentData.checkin)}</span>
                </p>
              </div>
            </div>

            {/* Staff & Notes Box */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-blue-600" />
                <span>Nhân Viên & Ghi Chú</span>
              </div>
              <div className="space-y-1.5 text-xs text-slate-600">
                <p className="flex items-center gap-2">
                  <BadgeCheck className="w-3.5 h-3.5 text-slate-400" />
                  <span>NV phụ trách: <strong className="text-slate-800">{currentData.employeeId || 'Chưa gán'}</strong></span>
                </p>
                <p className="bg-slate-50 p-2 rounded-lg border border-slate-100 italic text-slate-700">
                  "{currentData.note || 'Không có ghi chú thêm'}"
                </p>
              </div>
            </div>
          </div>

          {/* Status Transitions Section */}
          {currentData.status === 'CONFIRMED' && (
            <div className="p-4 rounded-xl bg-blue-50/80 border border-blue-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-blue-900 font-medium">
                <AlertTriangle className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Khách đã tới nhà hàng? Bấm <strong>Check-in</strong> để hoàn tất nhận bàn.</span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCancelReservation}
                  disabled={isProcessing}
                  className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold text-xs transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  <XCircle className="w-4 h-4 text-rose-600" />
                  <span>Hủy Lịch Đặt</span>
                </button>

                <button
                  type="button"
                  onClick={handleCheckIn}
                  disabled={isProcessing}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-all shadow-sm cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-200" />
                  <span>{isProcessing ? 'Đang xử lý...' : 'Check-In Nhận Bàn'}</span>
                </button>
              </div>
            </div>
          )}

          {currentData.status === 'CHECKED_IN' && (
            <div className="p-4 rounded-xl bg-rose-50/80 border border-rose-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-rose-900 font-medium">
                <Trash2 className="w-4 h-4 text-rose-600 shrink-0" />
                <span>Lịch đặt bàn đã check-in. Bạn có thể xóa lịch này qua API DELETE.</span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleDeleteCheckedIn}
                  disabled={isProcessing}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs transition-all shadow-sm cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{isProcessing ? 'Đang xóa...' : 'Xóa Lịch Đã Check-in'}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <div className="text-[11px] text-slate-400">
            {currentData.status === 'CHECKED_IN' ? 'Trạng thái: ĐÃ CHECK-IN' : ''}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl font-semibold text-xs transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
