import type { TableEntity } from '../types/restaurant';
import type { ReserveEntity } from '../types/reservation';

export const THREE_HOURS_MS = 3 * 60 * 60 * 1000;
export const ONE_HOUR_MS = 1 * 60 * 60 * 1000;

export interface TableAvailabilityResult {
  isAvailable: boolean;
  reason?: string;
  conflictingReservation?: ReserveEntity;
}

/**
 * Evaluates whether a table can be reserved at selectedCheckinMs according to the business rules:
 *
 * 1. Bàn hiện tại phải có trạng thái là 'EMPTY' (hoặc 'empty').
 *    Loại bỏ bàn đang dùng (OCCUPIED), bàn chưa dọn (DIRTY), bàn bị khóa (BLOCKED) hoặc bàn đã giữ chỗ (RESERVED).
 *
 * 2. Loại bỏ các bàn có lịch đặt CONFIRMED trong khoảng ±3 tiếng quanh giờ check-in.
 *    Nghĩa là: |selectedCheckinMs - reservationCheckinMs| <= 3 tiếng
 */
export function checkTableAvailability(
  table: TableEntity,
  tableReservations: ReserveEntity[],
  selectedCheckinMs: number,
  _nowMs: number = Date.now(),
  numberOfGuests?: number
): TableAvailabilityResult {
  const statusUpper = (table.status || '').toUpperCase();

  // RULE 1: Bàn hiện tại phải có trạng thái là EMPTY
  if (statusUpper !== 'EMPTY') {
    let reason = `Bàn không ở trạng thái trống (Trạng thái hiện tại: ${table.status})`;
    if (statusUpper === 'OCCUPIED') {
      reason = 'Bàn đang sử dụng (OCCUPIED)';
    } else if (statusUpper === 'DIRTY') {
      reason = 'Bàn chưa dọn dẹp (DIRTY)';
    } else if (statusUpper === 'BLOCKED') {
      reason = 'Bàn bị khóa (BLOCKED)';
    } else if (statusUpper === 'RESERVED') {
      reason = 'Bàn đã giữ chỗ (RESERVED)';
    }

    return {
      isAvailable: false,
      reason,
    };
  }

  // RULE 2: Bàn phải có sức chứa (maxPerson) lớn hơn hoặc bằng số lượng khách đang chọn
  if (numberOfGuests !== undefined && numberOfGuests > 0) {
    const tableMaxPerson = table.maxPerson ?? 4;
    if (tableMaxPerson < numberOfGuests) {
      return {
        isAvailable: false,
        reason: `Sức chứa của bàn (${tableMaxPerson} chỗ) không đủ cho ${numberOfGuests} khách`,
      };
    }
  }

  // RULE 3: Loại bỏ các bàn có lịch đặt CONFIRMED trong khoảng ±3 tiếng quanh giờ check-in
  for (const res of tableReservations) {
    // Chỉ kiểm tra các lịch đặt CONFIRMED
    const resStatusUpper = (res.status || '').toUpperCase();
    if (resStatusUpper !== 'CONFIRMED') {
      continue;
    }

    if (!res.checkin) continue;
    const resCheckinMs = new Date(res.checkin).getTime();
    if (isNaN(resCheckinMs)) continue;

    const blockedFrom = resCheckinMs - THREE_HOURS_MS;
    const blockedUntil = resCheckinMs + THREE_HOURS_MS;

    // selectedCheckinMs nằm trong khoảng ±3 tiếng quanh giờ check-in của reservation
    if (selectedCheckinMs >= blockedFrom && selectedCheckinMs <= blockedUntil) {
      const resTime = new Date(resCheckinMs);
      const resTimeStr = resTime.toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const resDateStr = resTime.toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
      });

      const fromStr = new Date(blockedFrom).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
      const untilStr = new Date(blockedUntil).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

      return {
        isAvailable: false,
        reason: `Trùng lịch đặt CONFIRMED lúc ${resTimeStr} ngày ${resDateStr} (Khóa trong khoảng ±3 tiếng: từ ${fromStr} đến ${untilStr})`,
        conflictingReservation: res,
      };
    }
  }

  return {
    isAvailable: true,
  };
}

/**
 * Helper to group a list of reservations by tableId
 */
export function groupReservationsByTableId(
  reservations: ReserveEntity[]
): Map<number, ReserveEntity[]> {
  const map = new Map<number, ReserveEntity[]>();
  for (const res of reservations) {
    if (!res.tableId) continue;
    const list = map.get(res.tableId) || [];
    list.push(res);
    map.set(res.tableId, list);
  }
  return map;
}

/**
 * Filter tables to only return available tables according to the business rules
 */
export function filterAvailableTables(
  tables: TableEntity[],
  reservations: ReserveEntity[],
  selectedCheckinMs: number,
  nowMs: number = Date.now(),
  numberOfGuests?: number
): {
  availableTables: TableEntity[];
  unavailableTablesMap: Map<number, TableAvailabilityResult>;
} {
  const reservationsByTable = groupReservationsByTableId(reservations);
  const availableTables: TableEntity[] = [];
  const unavailableTablesMap = new Map<number, TableAvailabilityResult>();

  for (const table of tables) {
    const tableResList = reservationsByTable.get(table.id) || [];
    const check = checkTableAvailability(table, tableResList, selectedCheckinMs, nowMs, numberOfGuests);

    if (check.isAvailable) {
      availableTables.push(table);
    } else {
      unavailableTablesMap.set(table.id, check);
    }
  }

  return {
    availableTables,
    unavailableTablesMap,
  };
}
