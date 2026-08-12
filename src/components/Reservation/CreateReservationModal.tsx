import React, { useState, useEffect } from 'react';
import {
  X,
  Calendar,
  Clock,
  User,
  Phone,
  Users,
  Building2,
  Layers,
  Utensils,
  FileText,
  AlertCircle,
  BadgeCheck,
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import { useReservation } from '../../context/ReservationContext';

interface CreateReservationModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTableId?: number;
}

export const CreateReservationModal: React.FC<CreateReservationModalProps> = ({
  isOpen,
  onClose,
  defaultTableId,
}) => {
  const { restaurants, floors, tables, selectedRestaurantId } = useRestaurant();
  const { addReservation } = useReservation();

  // Form States
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [restaurantId, setRestaurantId] = useState<number>(selectedRestaurantId || 1);
  const [floorId, setFloorId] = useState<number>(0);
  const [tableId, setTableId] = useState<number>(0);
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState('18:00');
  const [numberOfGuests, setNumberOfGuests] = useState<number>(2);
  const [note, setNote] = useState('');
  const [employeeId, setEmployeeId] = useState('EMP-001');

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Filtered lists
  const availableFloors = floors.filter((f) => f.restaurantId === restaurantId);
  const availableTables = tables.filter((t) => t.restaurantId === restaurantId && (floorId ? t.floorId === floorId : true));

  // Auto select default or first available floor/table
  useEffect(() => {
    if (defaultTableId) {
      const targetTable = tables.find((t) => t.id === defaultTableId);
      if (targetTable) {
        setRestaurantId(targetTable.restaurantId);
        setFloorId(targetTable.floorId);
        setTableId(targetTable.id);
        return;
      }
    }

    const firstFloor = availableFloors[0];
    if (firstFloor) {
      setFloorId(firstFloor.id);
    }
  }, [restaurantId, defaultTableId, availableFloors, tables]);

  useEffect(() => {
    const tableInFloor = availableTables[0];
    if (tableInFloor && (!tableId || !availableTables.some((t) => t.id === tableId))) {
      setTableId(tableInFloor.id);
    }
  }, [floorId, availableTables, tableId]);

  if (!isOpen) return null;

  const selectedTable = tables.find((t) => t.id === tableId);
  const isCapacityExceeded = selectedTable ? numberOfGuests > selectedTable.maxPerson : false;

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!customerName.trim()) {
      errs.customerName = 'Vui lòng nhập tên khách hàng';
    }
    if (!customerPhone.trim()) {
      errs.customerPhone = 'Vui lòng nhập số điện thoại';
    } else if (!/^[0-9\s+()-]{9,15}$/.test(customerPhone.trim())) {
      errs.customerPhone = 'Số điện thoại không hợp lệ';
    }
    if (!restaurantId) {
      errs.restaurantId = 'Vui lòng chọn cơ sở nhà hàng';
    }
    if (!tableId) {
      errs.tableId = 'Vui lòng chọn bàn ăn';
    }
    if (!date) {
      errs.date = 'Vui lòng chọn ngày check-in';
    }
    if (!time) {
      errs.time = 'Vui lòng chọn giờ check-in';
    }
    if (numberOfGuests < 1) {
      errs.numberOfGuests = 'Số lượng khách phải lớn hơn 0';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    // Combine date & time into ISO Checkin string
    const checkinIso = new Date(`${date}T${time}:00`).toISOString();

    addReservation({
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      restaurantId,
      floorId,
      tableId,
      checkin: checkinIso,
      numberOfGuests,
      note: note.trim(),
      employeeId: employeeId.trim() || 'EMP-001',
      status: 'CONFIRMED',
    });

    // Reset & close
    setCustomerName('');
    setCustomerPhone('');
    setNote('');
    setErrors({});
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-2xl my-8 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-white/10 backdrop-blur-md">
              <Calendar className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">Tạo Lịch Đặt Bàn Mới</h2>
              <p className="text-xs text-blue-100">Ghi nhận thông tin đặt chỗ trước của khách hàng</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
          {/* Section 1: Customer Information */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-blue-600" />
              <span>Thông tin khách hàng</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Customer Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Họ và tên khách hàng <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="VD: Nguyễn Văn A"
                    className={`w-full pl-9 pr-3 py-2 bg-slate-50 border rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:bg-white transition-all ${
                      errors.customerName
                        ? 'border-rose-400 focus:ring-rose-200'
                        : 'border-slate-200 focus:ring-blue-500/20 focus:border-blue-500'
                    }`}
                  />
                </div>
                {errors.customerName && (
                  <p className="text-[11px] text-rose-500 mt-1">{errors.customerName}</p>
                )}
              </div>

              {/* Customer Phone */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Số điện thoại liên hệ <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="VD: 0912 345 678"
                    className={`w-full pl-9 pr-3 py-2 bg-slate-50 border rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:bg-white transition-all ${
                      errors.customerPhone
                        ? 'border-rose-400 focus:ring-rose-200'
                        : 'border-slate-200 focus:ring-blue-500/20 focus:border-blue-500'
                    }`}
                  />
                </div>
                {errors.customerPhone && (
                  <p className="text-[11px] text-rose-500 mt-1">{errors.customerPhone}</p>
                )}
              </div>
            </div>
          </div>

          <hr className="border-slate-100" />

          {/* Section 2: Reservation Location (Restaurant, Floor, Table) */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
              <span>Vị trí xếp bàn</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Restaurant Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Cơ sở nhà hàng <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <select
                    value={restaurantId}
                    onChange={(e) => setRestaurantId(Number(e.target.value))}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all cursor-pointer"
                  >
                    {restaurants.map((res) => (
                      <option key={res.id} value={res.id}>
                        {res.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Floor Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tầng / Khu vực <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Layers className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <select
                    value={floorId}
                    onChange={(e) => setFloorId(Number(e.target.value))}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all cursor-pointer"
                  >
                    {availableFloors.map((fl) => (
                      <option key={fl.id} value={fl.id}>
                        {fl.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Table Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Bàn ăn <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Utensils className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <select
                    value={tableId}
                    onChange={(e) => setTableId(Number(e.target.value))}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all cursor-pointer"
                  >
                    {availableTables.length === 0 ? (
                      <option value={0}>Không có bàn khả dụng</option>
                    ) : (
                      availableTables.map((tbl) => (
                        <option key={tbl.id} value={tbl.id}>
                          Bàn {tbl.tableNumber} ({tbl.maxPerson} khách)
                        </option>
                      ))
                    )}
                  </select>
                </div>
                {errors.tableId && (
                  <p className="text-[11px] text-rose-500 mt-1">{errors.tableId}</p>
                )}
              </div>
            </div>
          </div>

          <hr className="border-slate-100" />

          {/* Section 3: Time & Guests */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-blue-600" />
              <span>Thời gian & Số lượng khách</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Checkin Date */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ngày Check-in <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all"
                  />
                </div>
              </div>

              {/* Checkin Time */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Giờ Check-in <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all"
                  />
                </div>
              </div>

              {/* Guests Count */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Số lượng khách <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Users className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={numberOfGuests}
                    onChange={(e) => setNumberOfGuests(Number(e.target.value))}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all"
                  />
                </div>
              </div>
            </div>

            {/* Capacity Warning Banner */}
            {isCapacityExceeded && selectedTable && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  <strong>Cảnh báo sức chứa:</strong> Số lượng khách ({numberOfGuests}) vượt quá sức chứa tối đa của bàn {selectedTable.tableNumber} ({selectedTable.maxPerson} khách). Hãy cân nhắc gộp bàn hoặc chọn bàn VIP.
                </span>
              </div>
            )}
          </div>

          <hr className="border-slate-100" />

          {/* Section 4: Employee & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Employee ID */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mã nhân viên phụ trách (Employee ID)
              </label>
              <div className="relative">
                <BadgeCheck className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  placeholder="EMP-001"
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all"
                />
              </div>
            </div>

            {/* Note */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ghi chú / Yêu cầu đặc biệt
              </label>
              <div className="relative">
                <FileText className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={2}
                  placeholder="VD: Sinh nhật, ghế trẻ em, trang trí hoa tươi..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all resize-none"
                />
              </div>
            </div>
          </div>

          {/* Form Actions Footer */}
          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-sm transition-all cursor-pointer flex items-center gap-2"
            >
              <BadgeCheck className="w-4 h-4" />
              <span>Xác Nhận Đặt Bàn</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
