import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Users,
  Phone,
  User,
  Store,
  Layers,
  Utensils,
  CheckCircle2,
  Sparkles,
  FileText,
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import { useReservation } from '../../context/ReservationContext';
import { useCustomer } from '../../context/CustomerContext';
import { findReservationForReserveApi } from '../../services/reservationApi';
import { getTablesByRestaurantAndFloorApi } from '../../services/tableApi';
import { filterAvailableTables } from '../../utils/reservationFilter';
import type { TableEntity } from '../../types/restaurant';
import type { ReserveEntity } from '../../types/reservation';

export const CustomerReservation: React.FC = () => {
  const { restaurants, floors, tables } = useRestaurant();
  const { reserveTable } = useReservation();
  const { customers, getLoyaltyPoints } = useCustomer();

  const [selectedRestId, setSelectedRestId] = useState<number>(restaurants[0]?.id || 1);
  const [selectedFloorId, setSelectedFloorId] = useState<number>(
    floors.find((f) => f.restaurantId === (restaurants[0]?.id || 1))?.id || 1
  );
  const [selectedTableId, setSelectedTableId] = useState<number>(0);

  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [checkinDate, setCheckinDate] = useState<string>(
    new Date(Date.now() + 86400000).toISOString().split('T')[0]
  );
  const [checkinTime, setCheckinTime] = useState<string>('18:30');
  const [numberOfGuests, setNumberOfGuests] = useState<number>(2);
  const [note, setNote] = useState<string>('');

  const [floorReservations, setFloorReservations] = useState<ReserveEntity[]>([]);
  const [floorTables, setFloorTables] = useState<TableEntity[]>([]);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const [createdReservationId, setCreatedReservationId] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const availableFloors = floors.filter((f) => f.restaurantId === selectedRestId);

  // Fetch confirmed reservations and tables for the chosen restaurant and floor
  useEffect(() => {
    let isCancelled = false;
    if (selectedRestId && selectedFloorId) {
      Promise.allSettled([
        findReservationForReserveApi(selectedRestId, selectedFloorId),
        getTablesByRestaurantAndFloorApi(selectedRestId, selectedFloorId),
      ]).then(([resResult, tblResult]) => {
        if (isCancelled) return;
        if (resResult.status === 'fulfilled' && resResult.value.body) {
          setFloorReservations(resResult.value.body);
        } else {
          setFloorReservations([]);
        }

        if (tblResult.status === 'fulfilled' && tblResult.value.body) {
          setFloorTables(tblResult.value.body);
        } else {
          const fallback = tables.filter(
            (t) => (t.restaurantId === selectedRestId || !t.restaurantId) && t.floorId === selectedFloorId
          );
          setFloorTables(fallback);
        }
      });
    }
    return () => {
      isCancelled = true;
    };
  }, [selectedRestId, selectedFloorId, tables]);

  // Selected check-in Instant
  const selectedCheckinMs = React.useMemo(() => {
    try {
      return new Date(`${checkinDate}T${checkinTime}:00`).getTime();
    } catch {
      return Date.now();
    }
  }, [checkinDate, checkinTime]);

  // Filter available tables based on the business rules
  const { availableTables } = React.useMemo(() => {
    const baseTables = floorTables.length > 0
      ? floorTables
      : tables.filter(
          (t) => (t.restaurantId === selectedRestId || !t.restaurantId) && t.floorId === selectedFloorId
        );
    return filterAvailableTables(baseTables, floorReservations, selectedCheckinMs, Date.now(), numberOfGuests);
  }, [floorTables, tables, selectedRestId, selectedFloorId, floorReservations, selectedCheckinMs, numberOfGuests]);

  // Auto-select table
  useEffect(() => {
    if (availableTables.length > 0) {
      const exists = availableTables.some((t) => t.id === selectedTableId);
      if (!exists) {
        setSelectedTableId(availableTables[0].id);
      }
    } else {
      setSelectedTableId(0);
    }
  }, [availableTables, selectedTableId]);

  const matchedCustomer = customerPhone.trim().length >= 9
    ? customers.find((c) => c.phone === customerPhone.trim())
    : null;

  const points = matchedCustomer ? getLoyaltyPoints(matchedCustomer.id) : 0;

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!customerName.trim() || !customerPhone.trim()) {
      alert('Vui lòng điền đầy đủ họ tên và số điện thoại!');
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const checkinIso = new Date(`${checkinDate}T${checkinTime}:00`).toISOString();

      await reserveTable({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        restaurantId: selectedRestId,
        floorId: selectedFloorId,
        tableId: selectedTableId,
        checkin: checkinIso,
        numberOfGuests,
        note: note.trim() || undefined,
      });

      setCreatedReservationId(Math.floor(Date.now() % 100000));
      setIsSuccess(true);
    } catch (err: any) {
      setSubmitError(err?.message || 'Không thể gửi yêu cầu đặt bàn');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setIsSuccess(false);
    setCreatedReservationId(null);
    setSubmitError(null);
    setNote('');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-24">
      {/* Title Header Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-800 to-slate-900 p-6 rounded-2xl text-white shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-blue-100 text-xs font-bold backdrop-blur-md">
            <Calendar className="w-3.5 h-3.5 text-blue-200" />
            <span>Đặt Bàn Trực Tuyến Nhanh Chóng</span>
          </span>
          <h2 className="text-2xl font-black tracking-tight">Giữ Bàn Đẹp Ngay</h2>
          <p className="text-xs text-blue-100">
            Đặt trước bàn ăn yêu thích, không lo hết chỗ giờ cao điểm & nhận ngay điểm tích lũy thành viên.
          </p>
        </div>
      </div>

      {isSuccess ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-12 text-center space-y-6 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-md animate-bounce">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div className="space-y-2 max-w-md mx-auto">
            <span className="inline-block px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs">
              ĐẶT BÀN THÀNH CÔNG
            </span>
            <h3 className="text-2xl font-extrabold text-slate-900">
              Mã Đặt Bàn: #{createdReservationId}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Cảm ơn quý khách <strong className="text-slate-900">{customerName}</strong>! Nhà hàng đã nhận thông tin lịch đặt bàn và sẵn sàng đón tiếp quý khách.
            </p>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 max-w-md mx-auto text-left text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Thời gian nhận bàn:</span>
              <span className="font-bold text-slate-900">
                {checkinTime} ngày {checkinDate}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Số lượng khách:</span>
              <span className="font-bold text-slate-900">{numberOfGuests} người</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">SĐT xác nhận:</span>
              <span className="font-bold text-slate-900">{customerPhone}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer"
          >
            Đặt Thêm Lịch Mới
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleBook}
          className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-2xs space-y-6"
        >
          {/* Step 1: Restaurant Location */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Store className="w-4 h-4 text-blue-600" />
              <span>1. Chọn cơ sở nhà hàng & Vị trí bàn</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {restaurants.map((rest) => (
                <button
                  key={rest.id}
                  type="button"
                  onClick={() => {
                    setSelectedRestId(rest.id);
                    const newFloors = floors.filter((f) => f.restaurantId === rest.id);
                    if (newFloors.length > 0) {
                      setSelectedFloorId(newFloors[0].id);
                      const newTables = tables.filter(
                        (t) => t.restaurantId === rest.id && t.floorId === newFloors[0].id
                      );
                      if (newTables.length > 0) setSelectedTableId(newTables[0].id);
                    }
                  }}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    selectedRestId === rest.id
                      ? 'bg-blue-50 border-blue-600 ring-2 ring-blue-500/20 text-blue-900 font-bold'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <p className="text-xs font-bold truncate">{rest.name}</p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{rest.address}</p>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="text-xs font-bold text-slate-600 mb-1 flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-slate-400" />
                  <span>Khu vực / Tầng</span>
                </label>
                <select
                  value={selectedFloorId}
                  onChange={(e) => {
                    const fid = Number(e.target.value);
                    setSelectedFloorId(fid);
                    const newTables = tables.filter(
                      (t) => t.restaurantId === selectedRestId && t.floorId === fid
                    );
                    if (newTables.length > 0) setSelectedTableId(newTables[0].id);
                  }}
                  className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:outline-none focus:border-blue-500"
                >
                  {availableFloors.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 mb-1 flex items-center gap-1">
                  <Utensils className="w-3.5 h-3.5 text-slate-400" />
                  <span>Bàn ưu tiên</span>
                </label>
                <select
                  value={selectedTableId}
                  onChange={(e) => setSelectedTableId(Number(e.target.value))}
                  className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:outline-none focus:border-blue-500"
                >
                  {availableTables.map((t) => (
                    <option key={t.id} value={t.id}>
                      Bàn {t.tableNumber} (Sức chứa: {t.maxPerson} khách)
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Step 2: Date, Time & Number of Guests */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-blue-600" />
              <span>2. Thời gian & Số lượng khách</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-600 mb-1 block">Ngày ăn</label>
                <input
                  type="date"
                  value={checkinDate}
                  onChange={(e) => setCheckinDate(e.target.value)}
                  className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 mb-1 block">Giờ nhận bàn</label>
                <input
                  type="time"
                  value={checkinTime}
                  onChange={(e) => setCheckinTime(e.target.value)}
                  className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 mb-1 block">Số khách</label>
                <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
                  <Users className="w-4 h-4 text-slate-400 ml-2" />
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={numberOfGuests}
                    onChange={(e) => setNumberOfGuests(Math.max(1, Number(e.target.value)))}
                    className="w-full bg-transparent text-xs font-extrabold text-slate-900 focus:outline-none"
                    required
                  />
                  <span className="text-xs text-slate-500 font-medium mr-2">người</span>
                </div>
              </div>
            </div>
          </div>

          {/* Step 3: Customer Information */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <User className="w-4 h-4 text-blue-600" />
              <span>3. Thông tin người đặt</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-600 mb-1 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>Số điện thoại</span>
                </label>
                <input
                  type="tel"
                  placeholder="Ví dụ: 0988123456"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 mb-1 flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  <span>Họ và tên</span>
                </label>
                <input
                  type="text"
                  placeholder="Nhập họ tên của bạn..."
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:outline-none focus:border-blue-500"
                  required
                />
              </div>
            </div>

            {matchedCustomer && (
              <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-xl text-xs text-emerald-900 flex items-center justify-between">
                <span>
                  Thành viên thân thiết: <strong>{matchedCustomer.fullName}</strong>
                </span>
                <span className="font-bold bg-white px-2 py-0.5 rounded shadow-2xs text-emerald-700">
                  {points} điểm tích lũy
                </span>
              </div>
            )}

            <div>
              <label className="text-xs font-bold text-slate-600 mb-1 flex items-center gap-1">
                <FileText className="w-3.5 h-3.5 text-slate-400" />
                <span>Ghi chú đặc biệt (Tùy chọn)</span>
              </label>
              <textarea
                placeholder="Ví dụ: Cần ghế trẻ em, trang trí tiệc sinh nhật, vị trí gần cửa sổ..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 resize-none"
              />
            </div>
          </div>

          {submitError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
              {submitError}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-98 disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            <span>{isSubmitting ? 'ĐANG GỬI YÊU CẦU...' : 'XÁC NHẬN GỬI YÊU CẦU ĐẶT BÀN'}</span>
          </button>
        </form>
      )}
    </div>
  );
};
