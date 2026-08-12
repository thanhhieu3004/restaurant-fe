import React, { useState } from 'react';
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
  Printer,
  BadgeCheck,
  Edit,
  Save,
  AlertTriangle,
} from 'lucide-react';
import type { Reservation, ReserveStatus } from '../../types/reservation';
import { useReservation } from '../../context/ReservationContext';
import { useRestaurant } from '../../context/RestaurantContext';

interface ReservationDetailModalProps {
  reservation: Reservation | null;
  isOpen: boolean;
  onClose: () => void;
  onPrint?: (reservation: Reservation) => void;
}

export const ReservationDetailModal: React.FC<ReservationDetailModalProps> = ({
  reservation,
  isOpen,
  onClose,
  onPrint,
}) => {
  const { updateReservationStatus, updateReservation, deleteReservation } = useReservation();
  const { restaurants, floors, tables } = useRestaurant();

  const [isEditing, setIsEditing] = useState(false);
  const [editCustomerName, setEditCustomerName] = useState('');
  const [editCustomerPhone, setEditCustomerPhone] = useState('');
  const [editGuests, setEditGuests] = useState(0);
  const [editNote, setEditNote] = useState('');
  const [editEmployeeId, setEditEmployeeId] = useState('');

  if (!isOpen || !reservation) return null;

  const currentRestaurant = restaurants.find((r) => r.id === reservation.restaurantId);
  const currentFloor = floors.find((f) => f.id === reservation.floorId);
  const currentTable = tables.find((t) => t.id === reservation.tableId);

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

  const handleStartEdit = () => {
    setEditCustomerName(reservation.customerName);
    setEditCustomerPhone(reservation.customerPhone);
    setEditGuests(reservation.numberOfGuests);
    setEditNote(reservation.note || '');
    setEditEmployeeId(reservation.employeeId || '');
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    updateReservation(reservation.id, {
      customerName: editCustomerName.trim(),
      customerPhone: editCustomerPhone.trim(),
      numberOfGuests: editGuests,
      note: editNote.trim(),
      employeeId: editEmployeeId.trim(),
    });
    setIsEditing(false);
  };

  const handleCheckIn = () => {
    updateReservationStatus(reservation.id, 'CHECKED_IN');
  };

  const handleCancelReservation = () => {
    if (window.confirm('Bạn có chắc chắn muốn hủy lịch đặt bàn này không?')) {
      updateReservationStatus(reservation.id, 'CANCELLED');
    }
  };

  const handleDelete = () => {
    if (window.confirm('Xóa hoàn toàn lịch đặt bàn khỏi hệ thống? Hành động này không thể hoàn tác.')) {
      deleteReservation(reservation.id);
      onClose();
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
              #{reservation.id}
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">Chi Tiết Đặt Bàn #{reservation.id}</h2>
              <p className="text-xs text-slate-400">
                Tạo lúc: {new Date(reservation.createdAt).toLocaleString('vi-VN')}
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
          {/* Status Header Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                Trạng thái hiện tại
              </span>
              {renderStatusBadge(reservation.status)}
            </div>

            <div className="flex items-center gap-2">
              {onPrint && (
                <button
                  type="button"
                  onClick={() => onPrint(reservation)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-600" />
                  <span>In Phiếu</span>
                </button>
              )}

              {reservation.status === 'CONFIRMED' && !isEditing && (
                <button
                  type="button"
                  onClick={handleStartEdit}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <Edit className="w-3.5 h-3.5 text-blue-600" />
                  <span>Chỉnh Sửa</span>
                </button>
              )}
            </div>
          </div>

          {/* Edit Form or Readonly View */}
          {isEditing ? (
            <div className="space-y-4 bg-blue-50/50 p-4 rounded-xl border border-blue-200">
              <h3 className="text-xs font-bold text-blue-900 uppercase tracking-wider flex items-center gap-1.5">
                <Edit className="w-4 h-4 text-blue-600" />
                <span>Chỉnh sửa thông tin lịch đặt</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Họ tên khách</label>
                  <input
                    type="text"
                    value={editCustomerName}
                    onChange={(e) => setEditCustomerName(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Số điện thoại</label>
                  <input
                    type="text"
                    value={editCustomerPhone}
                    onChange={(e) => setEditCustomerPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Số lượng khách</label>
                  <input
                    type="number"
                    min={1}
                    value={editGuests}
                    onChange={(e) => setEditGuests(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mã nhân viên phụ trách</label>
                  <input
                    type="text"
                    value={editEmployeeId}
                    onChange={(e) => setEditEmployeeId(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ghi chú yêu cầu</label>
                <textarea
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold text-xs"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Lưu Thay Đổi</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Customer Box */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-blue-600" />
                  <span>Khách Hàng</span>
                </div>
                <div className="space-y-1.5">
                  <p className="text-sm font-bold text-slate-900">{reservation.customerName}</p>
                  <p className="text-xs text-slate-600 flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-medium">{reservation.customerPhone}</span>
                  </p>
                  <p className="text-xs text-slate-600 flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    <span>Số lượng: <strong className="text-slate-900">{reservation.numberOfGuests} khách</strong></span>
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
                    <span className="font-semibold text-slate-800">{currentRestaurant?.name || `Cơ sở #${reservation.restaurantId}`}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Layers className="w-3.5 h-3.5 text-slate-400" />
                    <span>{currentFloor?.name || `Tầng #${reservation.floorId}`}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Utensils className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      Bàn: <strong className="text-blue-700 font-bold">Bàn {currentTable?.tableNumber || reservation.tableId}</strong> (Tối đa {currentTable?.maxPerson || '--'} người)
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
                    <span className="font-semibold text-slate-900">{formatCheckinDate(reservation.checkin)}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-base font-bold text-blue-600">{formatCheckinTime(reservation.checkin)}</span>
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
                    <span>NV phụ trách: <strong className="text-slate-800">{reservation.employeeId || 'Chưa gán'}</strong></span>
                  </p>
                  <p className="bg-slate-50 p-2 rounded-lg border border-slate-100 italic text-slate-700">
                    "{reservation.note || 'Không có ghi chú thêm'}"
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Status Transitions Section */}
          {reservation.status === 'CONFIRMED' && (
            <div className="p-4 rounded-xl bg-blue-50/80 border border-blue-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-blue-900 font-medium">
                <AlertTriangle className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Khách đã tới nhà hàng? Bấm <strong>Check-in</strong> để cập nhật bàn sang trạng thái <strong>ĐANG CÓ KHÁCH</strong>.</span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCancelReservation}
                  className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold text-xs transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <XCircle className="w-4 h-4 text-rose-600" />
                  <span>Hủy Lịch Đặt</span>
                </button>

                <button
                  type="button"
                  onClick={handleCheckIn}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-all shadow-sm cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-200" />
                  <span>Check-In Nhận Bàn</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={handleDelete}
            className="text-xs text-rose-600 hover:text-rose-800 font-medium cursor-pointer"
          >
            Xóa lịch đặt bàn này
          </button>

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
