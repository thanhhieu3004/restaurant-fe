export type OrderStatus = 'WAIT_CONFIRM' | 'COOKING' | 'COOKED' | 'PENDING' | 'COMPLETED' | 'WAITING' | 'CANCELED';

export type OrderDetailStatus = 'WAIT_CONFIRM' | 'COOKING' | 'COOKED' | 'SOLD_OUT' | 'CANCELED';

export const ORDER_STATUS_LABELS_VI: Record<string, string> = {
  WAIT_CONFIRM: 'Chờ xác nhận',
  COOKING: 'Đang nấu',
  COOKED: 'Đã nấu xong',
  PENDING: 'Chờ thanh toán',
  COMPLETED: 'Đã hoàn thành',
  WAITING: 'Đang chuẩn bị',
  CANCELED: 'Đã hủy',
};

export const ORDER_DETAIL_STATUS_LABELS_VI: Record<string, string> = {
  WAIT_CONFIRM: 'Chờ xác nhận',
  COOKING: 'Đang nấu',
  COOKED: 'Đã nấu xong',
  SOLD_OUT: 'Hết món',
  CANCELED: 'Đã hủy món',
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

// Next valid status transition rules based on user requirements and order-api.md
// In order-api.md:
// OrderStatus: WAIT_CONFIRM -> COOKING -> COOKED -> PENDING -> COMPLETED
// OrderDetailStatus: WAIT_CONFIRM -> COOKING -> (COOKED | SOLD_OUT)
export const NEXT_VALID_ORDER_STATUSES: Record<string, OrderStatus[]> = {
  WAIT_CONFIRM: ['COOKING', 'CANCELED'],
  COOKING: ['COOKED', 'CANCELED'],
  COOKED: ['PENDING', 'CANCELED'],
  PENDING: ['COMPLETED', 'CANCELED'],
  COMPLETED: [],
  WAITING: ['COOKED', 'PENDING', 'CANCELED'],
  CANCELED: [],
};

export const NEXT_VALID_ORDER_DETAIL_STATUSES: Record<string, OrderDetailStatus[]> = {
  WAIT_CONFIRM: ['COOKING'],
  COOKING: ['COOKED', 'SOLD_OUT'],
  COOKED: [],
  SOLD_OUT: [],
  CANCELED: [],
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

