export type OrderStatus = 'DINING' | 'WAIT_CONFIRM' | 'WAITING' | 'PENDING' | 'COMPLETED' | 'CANCELED';

export type OrderDetailStatus =
  | 'PENDING'
  | 'COOKING'
  | 'DONE'
  | 'SERVED'
  | 'CANCELED'
  | 'WAIT_CONFIRM'
  | 'COOKED'
  | 'SOLD_OUT';

export const ORDER_STATUS_LABELS_VI: Record<OrderStatus, string> = {
  DINING: 'Đang dùng bữa',
  WAIT_CONFIRM: 'Chờ xác nhận',
  WAITING: 'Đang chờ tiếp nhận',
  PENDING: 'Đang chuẩn bị & Phục vụ',
  COMPLETED: 'Đã hoàn thành',
  CANCELED: 'Đã hủy',
};

export const ORDER_DETAIL_STATUS_LABELS_VI: Record<OrderDetailStatus, string> = {
  PENDING: 'Chờ nấu',
  COOKING: 'Đang nấu',
  DONE: 'Đã nấu xong',
  SERVED: 'Đã phục vụ',
  CANCELED: 'Đã hủy món',
  WAIT_CONFIRM: 'Chờ xác nhận',
  COOKED: 'Đã nấu xong (Sắp ra món)',
  SOLD_OUT: 'Hết món',
};

// Backend Entity: FoodOrderStatus (WAITING, COMPLETED)
export type FoodOrderStatus = 'WAITING' | 'COMPLETED';

// Backend Entity: DetailStatus (WAITING, SOLD_OUT, COOKED, CANCELLED)
export type DetailStatus = 'WAITING' | 'COOKED' | 'SOLD_OUT' | 'CANCELLED';

export interface Order {
  id: number;
  customerPhone: string;
  customerName: string;
  tableId: number;
  floorId: number;
  restaurantId: number;
  totalPrice: number; // BigDecimal in Java
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface OrderDetail {
  orderId: number;
  foodId: number;
  quantity: number;
  foodName: string;
  currentPrice: number; // BigDecimal in Java
  status: OrderDetailStatus;
}

export interface OrderWithDetails extends Order {
  details: OrderDetail[];
  tableName?: string;
  floorName?: string;
  restaurantName?: string;
}

// Backend Entity: FoodOrderEntity
export interface FoodOrder {
  id: number;
  status: FoodOrderStatus;
  tableId: number;
  floorId: number;
  restaurantId: number;
  orderId: number;
  orderCreatedAt: string;
  createdAt: string;
  updatedAt: string;
}

// Backend Entity: FoodOrderDetailEntity (Composite Primary Key: FoodOrderDetailId { foodOrderId, foodId })
export interface FoodOrderDetail {
  foodOrderId: number;
  foodId: number;
  foodName: string;
  quantity: number;
  price: number; // BigDecimal in Java
  status: DetailStatus;
}

// Enriched FoodOrder with Details and relational names
export interface FoodOrderWithDetails extends FoodOrder {
  details: FoodOrderDetail[];
  tableName?: string;
  floorName?: string;
  restaurantName?: string;
  customerName?: string;
  customerPhone?: string;
}

// Next valid status transition rules based on backend-context.md
export const NEXT_VALID_ORDER_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  WAIT_CONFIRM: ['WAITING', 'PENDING', 'COMPLETED', 'CANCELED'],
  WAITING: ['PENDING', 'COMPLETED', 'CANCELED'],
  PENDING: ['COMPLETED'],
  COMPLETED: [],
  CANCELED: [],
};

export const NEXT_VALID_ORDER_DETAIL_STATUSES: Record<OrderDetailStatus, OrderDetailStatus[]> = {
  WAIT_CONFIRM: ['COOKING', 'COOKED', 'SOLD_OUT', 'CANCELED'],
  COOKING: ['COOKED', 'SOLD_OUT', 'CANCELED'],
  COOKED: [],
  CANCELED: [],
  SOLD_OUT: [],
};

// FoodOrderStatus transition rules: WAITING -> COMPLETED
export const NEXT_VALID_FOOD_ORDER_STATUSES: Record<FoodOrderStatus, FoodOrderStatus[]> = {
  WAITING: ['COMPLETED'],
  COMPLETED: [],
};

// DetailStatus transition rules: WAITING -> COOKED | SOLD_OUT | CANCELLED
export const NEXT_VALID_DETAIL_STATUSES: Record<DetailStatus, DetailStatus[]> = {
  WAITING: ['COOKED', 'SOLD_OUT', 'CANCELLED'],
  COOKED: [],
  SOLD_OUT: [],
  CANCELLED: [],
};

export function canTransitionOrderStatus(current: OrderStatus, next: OrderStatus): boolean {
  return NEXT_VALID_ORDER_STATUSES[current]?.includes(next) ?? false;
}

export function canTransitionOrderDetailStatus(
  current: OrderDetailStatus,
  next: OrderDetailStatus
): boolean {
  return NEXT_VALID_ORDER_DETAIL_STATUSES[current]?.includes(next) ?? false;
}

export function canTransitionFoodOrderStatus(current: FoodOrderStatus, next: FoodOrderStatus): boolean {
  return NEXT_VALID_FOOD_ORDER_STATUSES[current]?.includes(next) ?? false;
}

export function canTransitionDetailStatus(current: DetailStatus, next: DetailStatus): boolean {
  return NEXT_VALID_DETAIL_STATUSES[current]?.includes(next) ?? false;
}

