export type RestaurantStatus = 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE';

export type FloorStatus = 'ACTIVE' | 'MAINTENANCE' | 'CLOSED';

export type TableStatus = 'EMPTY' | 'OCCUPIED' | 'RESERVED' | 'DIRTY' | 'MAINTENANCE';

export interface Restaurant {
  id: number;
  name: string;
  address: string;
  phone: string;
  status: RestaurantStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Floor {
  id: number;
  restaurantId: number;
  index: number; // e.g. 1, 2, 3...
  name?: string; // e.g. "Tầng 1 - Sảnh chính", "Tầng 2 - Phòng máy lạnh", "Tầng 3 - Sân thượng VIP"
  status: FloorStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Table {
  id: number;
  restaurantId: number;
  floorId: number;
  tableNumber: string; // e.g. "T1-01", "T1-02", "VIP-01"
  qrCode: string; // QR code payload / URL
  status: TableStatus;
  maxPerson: number;
  createdAt: string;
  updatedAt: string;
}

export interface TableStatusFilterOption {
  value: 'ALL' | TableStatus;
  label: string;
  badgeClass: string;
}
