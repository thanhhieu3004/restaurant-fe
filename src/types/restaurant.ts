export type RestaurantStatus = 'ACTIVE' | 'INACTIVE';

export type FloorStatus = 'ACTIVE' | 'INACTIVE';

export type TableStatus = 'EMPTY' | 'RESERVED' | 'OCCUPIED' | 'DIRTY' | 'BLOCKED';

export interface Restaurant {
  id: number;
  name: string;
  address: string;
  phone: string;
  status: RestaurantStatus;
  createdAt?: string;
  updatedAt?: string;
}

// Alias Restaurant to RestaurantEntity for full compatibility
export type RestaurantEntity = Restaurant;

export interface Floor {
  id: number;
  restaurantId: number;
  index: number; // e.g. 1, 2, 3...
  name?: string; // Optional helper for display
  status: FloorStatus;
  createdAt?: string;
  updatedAt?: string;
}

// Alias Floor to FloorEntity for full compatibility
export type FloorEntity = Floor;

export interface FloorCreateRequest {
  index: number;
  restaurantId: number;
}

/**
 * Maps directly to backend TableEntity in TableController / tables table (table-api.md)
 */
export interface TableEntity {
  id: number;
  restaurantId?: number;
  floorId: number;
  index: number;
  tableNumber?: string;
  qrCode?: string;
  status: TableStatus;
  maxPerson: number;
  createdAt?: string;
  updatedAt?: string;
}

// Alias Table to TableEntity for compatibility
export type Table = TableEntity;

/**
 * Maps directly to backend CreateRequest in TableController (table-api.md):
 * { floorId: Long, restaurantId: Long, index: int, qrCode: String, maxPerson: int }
 */
export interface TableCreateRequest {
  floorId: number;
  restaurantId: number;
  index: number;
  qrCode?: string;
  maxPerson: number;
  tableNumber?: string;
  capacity?: number;
}

/**
 * Maps directly to backend TableUpdateRequest in TableController (PUT /restaurant/api/table)
 * TableUpdateRequest class in table-api.md:
 * { maxPerson: int, qrCode: String, tableId: Long }
 */
export interface TableUpdateRequest {
  tableId: number;
  maxPerson: number;
  qrCode?: string;
}

/**
 * Maps directly to backend ReserveRequest in TableController
 */
export interface TableReserveRequest {
  customerPhone: string;
  customerName: string;
  restaurantId: number;
  floorId: number;
  tableId: number;
  numberOfGuests: number;
}

/**
 * Maps directly to backend TableDto returned by /restaurant/api/table/qrCode/{qrCode} (table-api.md)
 */
export interface TableDto {
  id: number;
  restaurantId: number;
  restaurantAddress?: string;
  floorId: number;
  index: number;
  tableNumber?: string;
  qrCode: string;
  status: TableStatus | string;
  createdAt?: string;
  updatedAt?: string;
  maxPerson: number;
  restaurantName?: string;
  floorIndex?: number;
}

export interface TableStatusFilterOption {
  value: 'ALL' | TableStatus;
  label: string;
  badgeClass: string;
}

