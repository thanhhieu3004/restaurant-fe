export type ReserveStatus = 'CONFIRMED' | 'CHECKED_IN' | 'CANCELLED';

export interface Reservation {
  id: number;
  customerPhone: string;
  customerName: string;
  restaurantId: number;
  floorId: number;
  tableId: number;
  checkin: string; // ISO String (e.g. "2026-08-12T18:30:00.000Z")
  numberOfGuests: number;
  note?: string;
  status: ReserveStatus;
  employeeId?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Validates state transitions based on ReserveStatus.nextValidStatus() in ReserveEntity:
 * - CONFIRMED -> Set.of(CHECKED_IN, CANCELLED)
 * - CHECKED_IN, CANCELLED -> Set.of()
 */
export const canTransitionReserveStatus = (
  currentStatus: ReserveStatus,
  targetStatus: ReserveStatus
): boolean => {
  if (currentStatus === targetStatus) return true;
  if (currentStatus === 'CONFIRMED') {
    return targetStatus === 'CHECKED_IN' || targetStatus === 'CANCELLED';
  }
  return false;
};

export const getNextValidStatuses = (currentStatus: ReserveStatus): ReserveStatus[] => {
  if (currentStatus === 'CONFIRMED') {
    return ['CHECKED_IN', 'CANCELLED'];
  }
  return [];
};
