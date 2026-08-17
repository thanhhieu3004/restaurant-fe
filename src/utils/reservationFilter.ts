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
 * Evaluates whether a table can be reserved at selectedCheckinTime according to the business rules:
 *
 * 1. RULE BLOCKED:
 *    If table.status = BLOCKED -> cannot be selected.
 *
 * 2. RULE OCCUPIED:
 *    If table.status = OCCUPIED:
 *    blockedUntil = now + 3 hours
 *    If selectedCheckinTime < blockedUntil -> cannot be selected.
 *    If selectedCheckinTime >= blockedUntil -> continue checking reservation rules.
 *
 * 3. RULE DIRTY:
 *    If table.status = DIRTY:
 *    blockedUntil = now + 1 hour
 *    If selectedCheckinTime < blockedUntil -> cannot be selected.
 *    If selectedCheckinTime >= blockedUntil -> continue checking reservation rules.
 *
 * 4. RULE RESERVATION / RULE EMPTY / RULE RESERVED:
 *    - All reservations for this table must be checked.
 *    - For each reservation:
 *      blockedFrom = reservation.checkinTime - 3 hours
 *      blockedUntil = reservation.checkinTime + 3 hours
 *    - If selectedCheckinTime >= blockedFrom AND selectedCheckinTime < blockedUntil:
 *      Conflict detected -> cannot be selected.
 */
export function checkTableAvailability(
  table: TableEntity,
  tableReservations: ReserveEntity[],
  selectedCheckinMs: number,
  nowMs: number = Date.now()
): TableAvailabilityResult {
  // RULE BLOCKED: Nếu table.status = BLOCKED → không cho chọn.
  if (table.status === 'BLOCKED') {
    return {
      isAvailable: false,
      reason: 'Bàn đang tạm khóa phục vụ (BLOCKED)',
    };
  }

  // RULE OCCUPIED: Nếu table.status = OCCUPIED: blockedUntil = now + 3 hours
  if (table.status === 'OCCUPIED') {
    const blockedUntil = nowMs + THREE_HOURS_MS;
    if (selectedCheckinMs < blockedUntil) {
      const untilDate = new Date(blockedUntil);
      const timeStr = untilDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
      return {
        isAvailable: false,
        reason: `Bàn đang có khách ngồi (OCCUPIED). Chỉ khả dụng sau ${timeStr} (sau 3 tiếng).`,
      };
    }
  }

  // RULE DIRTY: Nếu table.status = DIRTY: blockedUntil = now + 1 hour
  if (table.status === 'DIRTY') {
    const blockedUntil = nowMs + ONE_HOUR_MS;
    if (selectedCheckinMs < blockedUntil) {
      const untilDate = new Date(blockedUntil);
      const timeStr = untilDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
      return {
        isAvailable: false,
        reason: `Bàn chưa dọn dẹp (DIRTY). Chỉ khả dụng sau ${timeStr} (sau 1 tiếng).`,
      };
    }
  }

  // RULE RESERVATION (Áp dụng cho mọi trạng thái bàn bao gồm EMPTY & RESERVED):
  // Một bàn có thể có nhiều reservation, phải kiểm tra TẤT CẢ reservation của từng bàn.
  for (const res of tableReservations) {
    // Chỉ xét các reservation hợp lệ (CONFIRMED hoặc chưa hoàn tất)
    if (res.status && res.status !== 'CONFIRMED') {
      continue;
    }

    if (!res.checkin) continue;
    const resCheckinMs = new Date(res.checkin).getTime();
    if (isNaN(resCheckinMs)) continue;

    const blockedFrom = resCheckinMs - THREE_HOURS_MS;
    const blockedUntil = resCheckinMs + THREE_HOURS_MS;

    // Nếu: selectedCheckinTime >= blockedFrom AND selectedCheckinTime < blockedUntil → conflict
    if (selectedCheckinMs >= blockedFrom && selectedCheckinMs < blockedUntil) {
      const fromStr = new Date(blockedFrom).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
      const untilStr = new Date(blockedUntil).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
      const resTimeStr = new Date(resCheckinMs).toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
      });

      return {
        isAvailable: false,
        reason: `Trùng lịch đặt lúc ${resTimeStr} (Bị chặn từ ${fromStr} đến ${untilStr})`,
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
  nowMs: number = Date.now()
): {
  availableTables: TableEntity[];
  unavailableTablesMap: Map<number, TableAvailabilityResult>;
} {
  const reservationsByTable = groupReservationsByTableId(reservations);
  const availableTables: TableEntity[] = [];
  const unavailableTablesMap = new Map<number, TableAvailabilityResult>();

  for (const table of tables) {
    const tableResList = reservationsByTable.get(table.id) || [];
    const check = checkTableAvailability(table, tableResList, selectedCheckinMs, nowMs);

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
