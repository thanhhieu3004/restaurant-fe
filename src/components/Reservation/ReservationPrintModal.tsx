import React from 'react';
import { X, Printer } from 'lucide-react';
import type { Reservation } from '../../types/reservation';
import { useRestaurant } from '../../context/RestaurantContext';

interface ReservationPrintModalProps {
  reservation: Reservation | null;
  isOpen: boolean;
  onClose: () => void;
}

export const ReservationPrintModal: React.FC<ReservationPrintModalProps> = ({
  reservation,
  isOpen,
  onClose,
}) => {
  const { restaurants, floors, tables } = useRestaurant();

  if (!isOpen || !reservation) return null;

  const restaurant = restaurants.find((r) => r.id === reservation.restaurantId);
  const floor = floors.find((f) => f.id === reservation.floorId);
  const table = tables.find((t) => t.id === reservation.tableId);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md my-8 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Printer className="w-4 h-4 text-blue-400" />
            <span className="font-bold text-sm">Xem Trước Phiếu Xác Nhận Đặt Bàn</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Print Receipt Paper Style Box */}
        <div className="p-6 bg-slate-100 flex justify-center">
          <div
            id="printable-reservation-ticket"
            className="w-full max-w-xs bg-white border border-slate-300 p-5 rounded-lg shadow-sm font-mono text-xs text-slate-900 space-y-4"
          >
            {/* Header branding */}
            <div className="text-center border-b border-dashed border-slate-300 pb-3 space-y-1">
              <p className="font-bold text-sm uppercase tracking-wider">{restaurant?.name || 'RestaurantOS'}</p>
              <p className="text-[10px] text-slate-500">{restaurant?.address}</p>
              <p className="text-[10px] text-slate-500">Hotline: {restaurant?.phone}</p>
              <div className="mt-2 inline-block px-2 py-0.5 bg-slate-100 rounded text-[10px] font-bold text-slate-700">
                PHIẾU XÁC NHẬN ĐẶT BÀN
              </div>
            </div>

            {/* Main Reservation Info */}
            <div className="space-y-2 border-b border-dashed border-slate-300 pb-3">
              <div className="flex justify-between">
                <span className="text-slate-500">Mã đặt bàn:</span>
                <span className="font-bold">#{reservation.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Khách hàng:</span>
                <span className="font-bold">{reservation.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Số điện thoại:</span>
                <span>{reservation.customerPhone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Số lượng khách:</span>
                <span className="font-bold">{reservation.numberOfGuests} người</span>
              </div>
            </div>

            {/* Table & Time */}
            <div className="space-y-2 border-b border-dashed border-slate-300 pb-3 bg-blue-50/50 p-2 rounded">
              <div className="flex justify-between items-center">
                <span className="text-slate-600 font-sans font-semibold">Bàn đặt:</span>
                <span className="text-base font-bold text-blue-700 font-sans">
                  Bàn {table?.tableNumber || reservation.tableId} ({floor?.name})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Ngày check-in:</span>
                <span className="font-bold">
                  {new Date(reservation.checkin).toLocaleDateString('vi-VN')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Giờ check-in:</span>
                <span className="font-bold text-blue-600">
                  {new Date(reservation.checkin).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>

            {/* Note & Staff */}
            <div className="space-y-1 text-[11px]">
              <p className="text-slate-500">Ghi chú:</p>
              <p className="italic bg-slate-50 p-1.5 rounded text-slate-800">
                {reservation.note || 'Không có ghi chú'}
              </p>
              <div className="flex justify-between text-slate-400 text-[10px] pt-1">
                <span>NV tạo: {reservation.employeeId || 'EMP-001'}</span>
                <span>Trạng thái: {reservation.status}</span>
              </div>
            </div>

            {/* Footer barcode placeholder */}
            <div className="text-center pt-2 border-t border-dashed border-slate-300 text-[10px] text-slate-400">
              <p className="tracking-widest font-bold">||||| | ||||| || ||||||</p>
              <p className="mt-1">Cảm ơn quý khách đã đặt bàn!</p>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-white border-t border-slate-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
          >
            Đóng
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>In Phiếu Ngay</span>
          </button>
        </div>
      </div>
    </div>
  );
};
