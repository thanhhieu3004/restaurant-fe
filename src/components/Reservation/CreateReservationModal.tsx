import React, { useState, useEffect, useMemo } from 'react';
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
  CheckCircle2,
  RefreshCw,
  ShieldAlert,
  Plus,
  Check,
  Info,
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import { useReservation } from '../../context/ReservationContext';
import { findReservationForReserveApi } from '../../services/reservationApi';
import { filterAvailableTables, groupReservationsByTableId } from '../../utils/reservationFilter';
import type { FloorEntity, TableEntity } from '../../types/restaurant';
import type { ReserveEntity } from '../../types/reservation';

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
  const {
    restaurants,
    floors: contextFloors,
    tables: contextTables,
    selectedRestaurantId,
    refreshTables,
    refreshFloors,
  } = useRestaurant();

  const { reserveTable } = useReservation();

  // Form Fields - Flow: Nhà hàng -> Lầu -> Khung giờ check-in -> Danh sách bàn có thể chọn
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [restaurantId, setRestaurantId] = useState<number>(() => {
    if (selectedRestaurantId) return selectedRestaurantId;
    if (restaurants.length > 0) return restaurants[0].id;
    return 1;
  });
  const [floorId, setFloorId] = useState<number>(0);
  const [tableId, setTableId] = useState<number>(0);

  // Date and Time Helpers
  const getTodayString = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const getCurrentTimeString = () => {
    const d = new Date();
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  const getDefaultFutureDateTime = () => {
    const d = new Date();
    d.setMinutes(d.getMinutes() + 30);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return {
      dateStr: `${year}-${month}-${day}`,
      timeStr: `${hours}:${minutes}`,
    };
  };

  const isTimeSlotInPast = (slot: string) => {
    if (date !== getTodayString()) return false;
    const now = new Date();
    const [hours, minutes] = slot.split(':').map(Number);
    const slotDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes, 0, 0);
    return slotDate.getTime() <= now.getTime();
  };

  const [date, setDate] = useState<string>(() => getDefaultFutureDateTime().dateStr);
  const [time, setTime] = useState<string>(() => getDefaultFutureDateTime().timeStr);
  const [numberOfGuests, setNumberOfGuests] = useState<number>(2);
  const [note, setNote] = useState('');

  // UI / Async States
  const [restaurantFloors, setRestaurantFloors] = useState<FloorEntity[]>([]);
  const [floorTables, setFloorTables] = useState<TableEntity[]>([]);
  const [floorReservations, setFloorReservations] = useState<ReserveEntity[]>([]);
  const [isLoadingFloors, setIsLoadingFloors] = useState(false);
  const [isLoadingTables, setIsLoadingTables] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [createdSummary, setCreatedSummary] = useState<{
    customerName: string;
    customerPhone: string;
    restaurantName: string;
    floorName: string;
    tableNumber: string;
    checkin: string;
    numberOfGuests: number;
    note?: string;
  } | null>(null);

  // Synchronize Restaurant ID when modal opens or selectedRestaurantId changes
  useEffect(() => {
    if (isOpen) {
      setIsSuccess(false);
      setSubmitError(null);
      setFormErrors({});

      const { dateStr, timeStr } = getDefaultFutureDateTime();
      setDate(dateStr);
      setTime(timeStr);

      const initialResId = selectedRestaurantId || (restaurants[0]?.id ?? 1);
      setRestaurantId(initialResId);

      // Handle defaultTableId if provided
      if (defaultTableId) {
        const foundTable = contextTables.find((t) => t.id === defaultTableId);
        if (foundTable) {
          setTableId(foundTable.id);
          if (foundTable.restaurantId) setRestaurantId(foundTable.restaurantId);
          if (foundTable.floorId) setFloorId(foundTable.floorId);
        }
      }
    }
  }, [isOpen, selectedRestaurantId, defaultTableId, restaurants, contextTables]);

  // Load floors dynamically when restaurant changes
  useEffect(() => {
    if (restaurantId) {
      const floorsForRes = contextFloors.filter((f) => f.restaurantId === restaurantId);
      setRestaurantFloors(floorsForRes as FloorEntity[]);
      if (floorsForRes.length > 0) {
        setFloorId((prevFloor) => {
          const exists = floorsForRes.some((f) => f.id === prevFloor);
          if (exists && prevFloor !== 0) return prevFloor;
          return floorsForRes[0].id;
        });
      } else {
        setFloorId(0);
      }
    }
  }, [restaurantId, contextFloors]);

  // Available floors
  const displayFloors = useMemo(() => {
    if (restaurantFloors.length > 0) return restaurantFloors;
    return contextFloors.filter((f) => f.restaurantId === restaurantId);
  }, [restaurantFloors, contextFloors, restaurantId]);

  // STEP 1 & 2: When restaurantId and floorId are selected, fetch CONFIRMED reservations and tables via APIs
  useEffect(() => {
    let isCancelled = false;

    if (restaurantId && floorId) {
      setIsLoadingTables(true);

      const tablesForFloor = contextTables.filter(
        (t) => (t.restaurantId === restaurantId || !t.restaurantId) && t.floorId === floorId
      );
      setFloorTables(tablesForFloor);

      findReservationForReserveApi(restaurantId, floorId)
        .then((res) => {
          if (!isCancelled && res.body) {
            setFloorReservations(res.body);
          } else if (!isCancelled) {
            setFloorReservations([]);
          }
        })
        .catch(() => {
          if (!isCancelled) setFloorReservations([]);
        })
        .finally(() => {
          if (!isCancelled) {
            setIsLoadingTables(false);
          }
        });
    }

    return () => {
      isCancelled = true;
    };
  }, [restaurantId, floorId, contextTables]);

  // Calculate selectedCheckin Instant (in milliseconds) from date & time
  const selectedCheckinMs = useMemo(() => {
    if (!date || !time) return Date.now();
    try {
      const [year, month, day] = date.split('-').map(Number);
      const [hours, minutes] = time.split(':').map(Number);
      const d = new Date(year, month - 1, day, hours, minutes, 0, 0);
      return d.getTime();
    } catch {
      return Date.now();
    }
  }, [date, time]);

  // STEP 3: Lọc danh sách bàn theo RULE RESERVATION, RULE EMPTY, RULE MAX_PERSON, RULE RESERVED, RULE OCCUPIED, RULE DIRTY, RULE BLOCKED
  const { availableTables } = useMemo(() => {
    // Determine the base list of tables for this floor
    const baseTables = floorTables.length > 0
      ? floorTables
      : contextTables.filter(
          (t) => (t.restaurantId === restaurantId || !t.restaurantId) && t.floorId === floorId
        );

    // Apply strict conflict & status rules, AND filter by maxPerson >= numberOfGuests
    return filterAvailableTables(baseTables, floorReservations, selectedCheckinMs, Date.now(), numberOfGuests);
  }, [floorTables, contextTables, restaurantId, floorId, floorReservations, selectedCheckinMs, numberOfGuests]);

  // Total available tables count across floors for preview
  const floorAvailableCountMap = useMemo(() => {
    const map = new Map<number, number>();
    const reservationsByTable = groupReservationsByTableId(floorReservations);

    displayFloors.forEach((fl) => {
      const tablesOnFloor = (floorTables.length > 0 ? floorTables : contextTables).filter(
        (t) => (t.restaurantId === restaurantId || !t.restaurantId) && t.floorId === fl.id
      );

      const count = tablesOnFloor.filter((t) => {
        const tableResList = fl.id === floorId ? (reservationsByTable.get(t.id) || []) : [];
        const res = filterAvailableTables([t], tableResList, selectedCheckinMs, Date.now(), numberOfGuests);
        return res.availableTables.length > 0;
      }).length;

      map.set(fl.id, count);
    });
    return map;
  }, [displayFloors, floorTables, contextTables, restaurantId, floorId, floorReservations, selectedCheckinMs, numberOfGuests]);

  // Auto-select table if current tableId is not in availableTables
  useEffect(() => {
    if (availableTables.length > 0) {
      const exists = availableTables.some((t) => t.id === tableId);
      if (!exists && (!defaultTableId || !availableTables.some((t) => t.id === defaultTableId))) {
        setTableId(availableTables[0].id);
      }
    } else {
      setTableId(0);
    }
  }, [availableTables, tableId, defaultTableId]);

  // Selected Entities Details
  const currentRestaurant = restaurants.find((r) => r.id === restaurantId);
  const currentFloor = displayFloors.find((f) => f.id === floorId);
  const currentTable = availableTables.find((t) => t.id === tableId);

  // Quick preset time slots
  const quickTimeSlots = ['11:30', '12:00', '12:30', '18:00', '18:30', '19:00', '19:30', '20:00'];

  const validateForm = () => {
    const errs: Record<string, string> = {};

    if (!customerName.trim()) {
      errs.customerName = 'Vui lòng nhập họ và tên khách hàng';
    } else if (customerName.trim().length < 2) {
      errs.customerName = 'Tên khách hàng tối thiểu 2 ký tự';
    }

    const phoneDigits = customerPhone.replace(/\D/g, '');
    if (!customerPhone.trim()) {
      errs.customerPhone = 'Vui lòng nhập số điện thoại liên hệ';
    } else if (phoneDigits.length < 9 || phoneDigits.length > 11) {
      errs.customerPhone = 'Số điện thoại không hợp lệ (9 - 11 chữ số)';
    }

    if (!restaurantId) {
      errs.restaurantId = 'Vui lòng chọn cơ sở nhà hàng';
    }

    if (!floorId) {
      errs.floorId = 'Vui lòng chọn tầng / khu vực';
    }

    if (!tableId) {
      errs.tableId = 'Vui lòng chọn một bàn ăn khả dụng';
    }

    if (!date) {
      errs.date = 'Vui lòng chọn ngày check-in';
    }

    if (!time) {
      errs.time = 'Vui lòng chọn giờ check-in';
    }

    if (date && time) {
      const [year, month, day] = date.split('-').map(Number);
      const [hours, minutes] = time.split(':').map(Number);
      const selectedMs = new Date(year, month - 1, day, hours, minutes, 0, 0).getTime();
      const nowMs = Date.now();

      if (selectedMs <= nowMs) {
        errs.time = 'Giờ check-in phải ở trong tương lai (sau thời điểm hiện tại)';
      }
    }

    if (!numberOfGuests || numberOfGuests < 1) {
      errs.numberOfGuests = 'Số khách tối thiểu là 1';
    }

    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!validateForm()) {
      return;
    }

    // Build ISO-8601 UTC checkin string: e.g. "2026-08-16T18:30:00.000Z"
    let checkinIso: string;
    try {
      const [year, month, day] = date.split('-').map(Number);
      const [hours, minutes] = time.split(':').map(Number);
      const checkinDate = new Date(year, month - 1, day, hours, minutes, 0);
      if (checkinDate.getTime() <= Date.now()) {
        setSubmitError('Giờ check-in phải ở trong tương lai. Vui lòng chọn lại thời gian check-in.');
        return;
      }
      checkinIso = checkinDate.toISOString();
    } catch {
      setSubmitError('Thời gian check-in không hợp lệ');
      return;
    }

    setIsSubmitting(true);

    try {
      // Backend Request Payload: ReserveTableRequest
      const payload = {
        restaurantId: Number(restaurantId),
        floorId: Number(floorId),
        tableId: Number(tableId),
        numberOfGuests: Number(numberOfGuests),
        checkin: checkinIso,
        customerPhone: customerPhone.trim(),
        customerName: customerName.trim(),
        note: note.trim() || undefined,
      };

      await reserveTable(payload);

      // Refresh table data to update status
      refreshTables();
      refreshFloors();

      // Record summary for success screen
      const formattedTableName = currentTable
        ? currentTable.index !== undefined
          ? `Bàn ${currentTable.index}`
          : currentTable.tableNumber
          ? currentTable.tableNumber.toLowerCase().startsWith('bàn')
            ? currentTable.tableNumber
            : `Bàn ${currentTable.tableNumber}`
          : `Bàn ${currentTable.id}`
        : `Bàn ${tableId}`;

      setCreatedSummary({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        restaurantName: currentRestaurant?.name || `Nhà hàng ID #${restaurantId}`,
        floorName: currentFloor?.name || `Tầng ${currentFloor?.index || floorId}`,
        tableNumber: formattedTableName,
        checkin: `${time} - ${date.split('-').reverse().join('/')}`,
        numberOfGuests: Number(numberOfGuests),
        note: note.trim() || undefined,
      });

      setIsSuccess(true);
    } catch (err: any) {
      console.error('[CreateReservationModal] Submission failed:', err);
      setSubmitError(err?.message || 'Không thể tạo lịch đặt bàn. Vui lòng kiểm tra lại kết nối và dữ liệu.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetForNew = () => {
    setCustomerName('');
    setCustomerPhone('');
    setNote('');
    setNumberOfGuests(2);
    const { dateStr, timeStr } = getDefaultFutureDateTime();
    setDate(dateStr);
    setTime(timeStr);
    setIsSuccess(false);
    setSubmitError(null);
    setFormErrors({});
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-8">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600/30 text-blue-400 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base leading-tight flex items-center gap-2">
                <span>Tạo Lịch Đặt Bàn Mới</span>
                <span className="text-[10px] bg-blue-500/20 text-blue-300 font-mono px-2 py-0.5 rounded font-medium">
                  POST /api/reservation/reserve
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Quy trình: Nhà hàng → Lầu → Khung giờ check-in → Danh sách bàn có thể chọn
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

        {/* Success Confirmation View */}
        {isSuccess && createdSummary ? (
          <div className="p-6 sm:p-8 space-y-6 text-center">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div className="space-y-1">
              <h4 className="text-xl font-bold text-slate-900">Đặt Bàn Thành Công!</h4>
              <p className="text-xs text-slate-500">
                Lịch đặt bàn đã được gửi đến hệ thống với trạng thái CONFIRMED.
              </p>
            </div>

            {/* Summary Ticket */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 text-left space-y-4 max-w-lg mx-auto shadow-2xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Khách hàng</span>
                  <p className="text-sm font-bold text-slate-900">{createdSummary.customerName}</p>
                  <p className="text-xs text-slate-500 font-mono">{createdSummary.customerPhone}</p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Trạng thái</span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold mt-0.5">
                    CONFIRMED
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-400 font-medium">Cơ sở nhà hàng:</span>
                  <p className="font-bold text-slate-800">{createdSummary.restaurantName}</p>
                </div>
                <div>
                  <span className="text-slate-400 font-medium">Vị trí bàn:</span>
                  <p className="font-bold text-blue-700">
                    {createdSummary.tableNumber} ({createdSummary.floorName})
                  </p>
                </div>
                <div>
                  <span className="text-slate-400 font-medium">Thời gian đến:</span>
                  <p className="font-bold text-slate-800">{createdSummary.checkin}</p>
                </div>
                <div>
                  <span className="text-slate-400 font-medium">Số lượng khách:</span>
                  <p className="font-bold text-slate-800">{createdSummary.numberOfGuests} người</p>
                </div>
              </div>

              {createdSummary.note && (
                <div className="pt-2 border-t border-slate-200 text-xs">
                  <span className="text-slate-400 font-medium">Ghi chú:</span>
                  <p className="italic text-slate-700 mt-0.5">"{createdSummary.note}"</p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleResetForNew}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-colors cursor-pointer shadow-2xs"
              >
                <Plus className="w-4 h-4" />
                <span>Tạo lịch khác</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-colors shadow-sm cursor-pointer"
              >
                Hoàn tất & Đóng
              </button>
            </div>
          </div>
        ) : (
          /* Main Create Form */
          <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto max-h-[80vh]">
            {/* Error Banner */}
            {submitError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-bold">Lỗi đặt bàn</p>
                  <p className="text-[11px] text-rose-700 mt-0.5">{submitError}</p>
                </div>
              </div>
            )}

            {/* Section 1: Customer Info */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 pb-1 border-b border-slate-100">
                <User className="w-4 h-4 text-blue-600" />
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  1. Thông Tin Khách Hàng
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Customer Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Họ và tên khách hàng <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Ví dụ: Nguyễn Văn An"
                      value={customerName}
                      onChange={(e) => {
                        setCustomerName(e.target.value);
                        if (formErrors.customerName) {
                          setFormErrors((prev) => ({ ...prev, customerName: '' }));
                        }
                      }}
                      className={`w-full pl-9 pr-3 py-2 bg-slate-50 border rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:bg-white transition-all ${
                        formErrors.customerName
                          ? 'border-rose-400 focus:ring-rose-500/20'
                          : 'border-slate-300 focus:ring-blue-500/20 focus:border-blue-500'
                      }`}
                    />
                  </div>
                  {formErrors.customerName && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">
                      {formErrors.customerName}
                    </p>
                  )}
                </div>

                {/* Customer Phone */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Số điện thoại liên hệ <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      placeholder="Ví dụ: 0912345678"
                      value={customerPhone}
                      onChange={(e) => {
                        setCustomerPhone(e.target.value);
                        if (formErrors.customerPhone) {
                          setFormErrors((prev) => ({ ...prev, customerPhone: '' }));
                        }
                      }}
                      className={`w-full pl-9 pr-3 py-2 bg-slate-50 border rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:bg-white transition-all font-mono ${
                        formErrors.customerPhone
                          ? 'border-rose-400 focus:ring-rose-500/20'
                          : 'border-slate-300 focus:ring-blue-500/20 focus:border-blue-500'
                      }`}
                    />
                  </div>
                  {formErrors.customerPhone && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">
                      {formErrors.customerPhone}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Section 2: FLOW Step 1 & 2 - Location (Nhà hàng & Lầu) */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-blue-600" />
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    2. Chọn Cơ Sở Nhà Hàng & Lầu
                  </h4>
                </div>
              </div>

              {/* Restaurant Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Cơ sở nhà hàng (restaurantId) <span className="text-rose-500">*</span>
                </label>
                <select
                  value={restaurantId}
                  onChange={(e) => setRestaurantId(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
                >
                  {restaurants.map((res) => (
                    <option key={res.id} value={res.id}>
                      {res.name} {res.address ? `— ${res.address}` : ''} (ID #{res.id})
                    </option>
                  ))}
                </select>
              </div>

              {/* Floor Selection */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-700">
                    Lầu / Khu vực (floorId) <span className="text-rose-500">*</span>
                  </label>
                  {isLoadingFloors && (
                    <span className="text-[11px] text-blue-600 flex items-center gap-1">
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      <span>Đang tải danh sách lầu...</span>
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {displayFloors.map((fl) => {
                    const availCount = floorAvailableCountMap.get(fl.id) ?? 0;
                    return (
                      <button
                        key={fl.id}
                        type="button"
                        onClick={() => setFloorId(fl.id)}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          floorId === fl.id
                            ? 'border-blue-600 bg-blue-50 text-blue-900 ring-2 ring-blue-500/20 font-bold'
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 text-xs font-bold">
                            <Layers className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            <span className="truncate">{fl.name || `Tầng ${fl.index}`}</span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between mt-1 pt-1 border-t border-slate-100 text-[10px]">
                          <span className="text-slate-400">ID #{fl.id}</span>
                          <span className={`font-semibold ${availCount > 0 ? 'text-emerald-700' : 'text-slate-400'}`}>
                            {availCount > 0 ? `${availCount} bàn khả dụng` : 'Xem bàn'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
                {formErrors.floorId && (
                  <p className="text-[11px] text-rose-600 mt-1 font-medium">{formErrors.floorId}</p>
                )}
              </div>
            </div>

            {/* Section 3: FLOW Step 3 - Khung Giờ Check-in */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-2 pb-1 border-b border-slate-100">
                <Clock className="w-4 h-4 text-blue-600" />
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  3. Khung Giờ Check-in & Số Khách
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Date */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Ngày check-in <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="date"
                      min={getTodayString()}
                      value={date}
                      onChange={(e) => {
                        setDate(e.target.value);
                        if (formErrors.date || formErrors.time) {
                          setFormErrors((prev) => ({ ...prev, date: '', time: '' }));
                        }
                      }}
                      className={`w-full pl-9 pr-3 py-2 bg-slate-50 border rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:bg-white transition-all ${
                        formErrors.date
                          ? 'border-rose-400 focus:ring-rose-500/20'
                          : 'border-slate-300 focus:ring-blue-500/20 focus:border-blue-500'
                      }`}
                    />
                  </div>
                  {formErrors.date && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">{formErrors.date}</p>
                  )}
                </div>

                {/* Time */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Giờ check-in <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="time"
                      min={date === getTodayString() ? getCurrentTimeString() : undefined}
                      value={time}
                      onChange={(e) => {
                        setTime(e.target.value);
                        if (formErrors.time || formErrors.date) {
                          setFormErrors((prev) => ({ ...prev, time: '', date: '' }));
                        }
                      }}
                      className={`w-full pl-9 pr-3 py-2 bg-slate-50 border rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:bg-white transition-all font-mono ${
                        formErrors.time
                          ? 'border-rose-400 focus:ring-rose-500/20'
                          : 'border-slate-300 focus:ring-blue-500/20 focus:border-blue-500'
                      }`}
                    />
                  </div>
                  {formErrors.time && (
                    <p className="text-[11px] text-rose-600 mt-1 font-medium">{formErrors.time}</p>
                  )}
                </div>

                {/* Number of Guests */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Số lượng khách <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setNumberOfGuests((prev) => Math.max(1, prev - 1))}
                      className="w-9 h-9 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 font-bold text-slate-700 flex items-center justify-center cursor-pointer"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={numberOfGuests}
                      onChange={(e) => setNumberOfGuests(Math.max(1, parseInt(e.target.value, 10) || 1))}
                      className="flex-1 text-center py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setNumberOfGuests((prev) => prev + 1)}
                      className="w-9 h-9 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 font-bold text-slate-700 flex items-center justify-center cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              {/* Quick Time Presets */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] text-slate-400 font-semibold">Khung giờ phổ biến:</span>
                {quickTimeSlots.map((slot) => {
                  const isPast = isTimeSlotInPast(slot);
                  return (
                    <button
                      key={slot}
                      type="button"
                      disabled={isPast}
                      onClick={() => {
                        setTime(slot);
                        if (formErrors.time || formErrors.date) {
                          setFormErrors((prev) => ({ ...prev, time: '', date: '' }));
                        }
                      }}
                      title={isPast ? 'Khung giờ này đã qua trong ngày hôm nay' : `Chọn khung giờ ${slot}`}
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold transition-colors ${
                        isPast
                          ? 'bg-slate-100 text-slate-300 cursor-not-allowed line-through'
                          : time === slot
                          ? 'bg-blue-600 text-white shadow-2xs cursor-pointer'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer'
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section 4: FLOW Step 4 - Danh Sách Bàn Có Thể Chọn (Filter Rules) */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Utensils className="w-4 h-4 text-blue-600" />
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    4. Danh Sách Bàn Có Thể Chọn
                  </h4>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  <Check className="w-3 h-3" />
                  <span>{availableTables.length} bàn khả dụng</span>
                </span>
              </div>

              {/* Conflict rules explanation note */}
              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-600 flex items-start gap-2">
                <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <span>
                  Hệ thống chỉ hiển thị bàn <strong>Trống (EMPTY)</strong> có sức chứa <strong>maxPerson ≥ {numberOfGuests} khách</strong> và tự động loại bỏ các bàn bị trùng lịch đặt <strong>CONFIRMED (trong khoảng ±3 tiếng)</strong> quanh giờ check-in ({time}), bàn đang dùng, chưa dọn hoặc bị khóa.
                </span>
              </div>

              {/* Interactive Table Picker Grid */}
              <div>
                {isLoadingTables ? (
                  <div className="py-8 flex flex-col items-center justify-center gap-2 text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
                    <RefreshCw className="w-5 h-5 animate-spin text-blue-600" />
                    <span className="text-xs font-semibold">Đang kiểm tra xung đột lịch đặt và tải danh sách bàn...</span>
                  </div>
                ) : availableTables.length === 0 ? (
                  <div className="p-5 rounded-xl border border-dashed border-amber-300 bg-amber-50/60 text-center text-xs space-y-1">
                    <Utensils className="w-6 h-6 text-amber-500 mx-auto mb-1" />
                    <p className="font-bold text-slate-800">Không có bàn nào đủ sức chứa ({numberOfGuests} khách) hoặc khả dụng tại khung giờ này</p>
                    <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                      Không tìm thấy bàn trống nào có maxPerson ≥ {numberOfGuests} trên lầu này hoặc tất cả bàn đã bị trùng lịch đặt. Vui lòng giảm số lượng khách, chọn lầu khác hoặc đổi khung giờ.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 max-h-52 overflow-y-auto p-2 bg-slate-50 rounded-xl border border-slate-200">
                    {availableTables.map((tbl) => {
                      const isSelected = tableId === tbl.id;
                      const displayNum = tbl.index !== undefined
                        ? `Bàn ${tbl.index}`
                        : tbl.tableNumber
                        ? (tbl.tableNumber.toLowerCase().startsWith('bàn') ? tbl.tableNumber : `Bàn ${tbl.tableNumber}`)
                        : `Bàn ${tbl.id}`;

                      return (
                        <button
                          key={tbl.id}
                          type="button"
                          onClick={() => setTableId(tbl.id)}
                          className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-between gap-1 relative ${
                            isSelected
                              ? 'border-blue-600 bg-blue-600 text-white shadow-md ring-2 ring-blue-400/40'
                              : 'border-slate-200 bg-white hover:border-emerald-400 hover:bg-emerald-50/30 text-slate-800'
                          }`}
                        >
                          <span className={`text-xs font-black tracking-tight ${isSelected ? 'text-white' : 'text-slate-900'}`}>
                            {displayNum}
                          </span>

                          <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${
                            isSelected ? 'bg-white/25 text-white' : 'bg-emerald-100 text-emerald-800'
                          }`}>
                            Khả dụng
                          </span>

                          <span className={`text-[10px] flex items-center gap-0.5 ${isSelected ? 'text-blue-100' : 'text-slate-400'}`}>
                            <Users className="w-3 h-3" />
                            <span>{tbl.maxPerson} chỗ</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
                {formErrors.tableId && (
                  <p className="text-[11px] text-rose-600 mt-1 font-medium">{formErrors.tableId}</p>
                )}

                {/* Table Capacity Warnings */}
                {currentTable && (
                  <div className="mt-2 space-y-1.5">
                    {numberOfGuests > (currentTable.maxPerson || 4) && (
                      <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>
                          <strong>Lưu ý sức chứa:</strong> {currentTable.index !== undefined ? `Bàn ${currentTable.index}` : (currentTable.tableNumber ? (currentTable.tableNumber.toLowerCase().startsWith('bàn') ? currentTable.tableNumber : `Bàn ${currentTable.tableNumber}`) : `Bàn ${currentTable.id}`)} có sức chứa tối đa {currentTable.maxPerson} người. Bạn đang đặt cho {numberOfGuests} khách.
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Section 5: Special Notes */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center gap-2 pb-1 border-b border-slate-100">
                <FileText className="w-4 h-4 text-blue-600" />
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  5. Yêu Cầu & Ghi Chú Đặc Biệt
                </h4>
              </div>

              <textarea
                rows={2}
                placeholder="Ví dụ: Khách tổ chức sinh nhật, chuẩn bị ghế trẻ em, xếp vị trí gần cửa sổ, ăn chay..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white"
              />
            </div>

            {/* Live Summary Preview Box */}
            <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200 text-xs space-y-1.5">
              <div className="flex items-center justify-between font-bold text-blue-900">
                <span>Tóm tắt lịch đặt</span>
                <span>{numberOfGuests} khách</span>
              </div>
              <div className="text-blue-800 flex items-center justify-between text-[11px]">
                <span>
                  {currentRestaurant?.name || 'Nhà hàng'} • {currentFloor?.name || `Lầu ${floorId}`} • {' '}
                  {currentTable
                    ? currentTable.index !== undefined
                      ? `Bàn ${currentTable.index}`
                      : currentTable.tableNumber
                      ? currentTable.tableNumber.toLowerCase().startsWith('bàn')
                        ? currentTable.tableNumber
                        : `Bàn ${currentTable.tableNumber}`
                      : `Bàn ${currentTable.id}`
                    : tableId ? `Bàn ${tableId}` : 'Chưa chọn bàn'}
                </span>
                <span className="font-mono font-bold">
                  {time} ({date.split('-').reverse().join('/')})
                </span>
              </div>
            </div>

            {/* Action Footer */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-100 cursor-pointer disabled:opacity-50"
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                disabled={isSubmitting || availableTables.length === 0}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-md shadow-blue-500/20 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Đang gửi đặt bàn...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Xác Nhận Đặt Bàn</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
