export type ReserveStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'SEATED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'CHECKED_IN';

export interface ApiResponse<T> {
  message: string;
  body: T;
}

export interface SpringPage<T> {
  content: T[];
  totalPages: number;
  totalElements: number;
  size: number;
  number: number; // 0-based current page index
  first: boolean;
  last: boolean;
  empty: boolean;
  numberOfElements?: number;
  pageable?: {
    pageNumber: number;
    pageSize: number;
    offset?: number;
    paged?: boolean;
    unpaged?: boolean;
  };
}

export interface ReserveTableRequest {
  restaurantId: number;
  floorId: number;
  tableId: number;
  numberOfGuests: number;
  checkin: string; // Instant (ISO-8601 string, e.g. "2026-08-14T19:00:00.000Z")
  customerPhone: string;
  customerName: string;
  note?: string;
}

export interface ReserveEntity {
  id: number;
  customerPhone: string;
  customerName: string;
  restaurantId: number;
  floorId: number;
  tableId: number;
  checkin: string; // Instant (ISO-8601 string)
  numberOfGuests: number;
  note?: string;
  status: ReserveStatus;
  employeeId?: string;
  createdAt: string; // Instant (ISO-8601 string)
  updatedAt: string; // Instant (ISO-8601 string)
}

// Alias for backwards compatibility with UI components
export type Reservation = ReserveEntity;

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
