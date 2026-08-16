import type { OrderStatus } from '../types/order';
import { fetchWithAuth } from './apiClient';

export interface Food {
  id?: number;
  quantity: number;
  currentPrice: number;
  foodName: string;
}

export interface OrderCreateRequest {
  customerPhone: string;
  customerName: string;
  totalPrice: number;
  foods: Food[];
  tableId: number;
  floorId: number;
  restaurantId: number;
}

export interface OrderEntity {
  id: number;
  customerPhone: string;
  customerName: string;
  tableId: number;
  floorId: number;
  restaurantId: number;
  totalPrice: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface OrderDetailDto {
  foodName: string;
  quantity: number;
  currentPrice: number;
  status: 'COOKING' | 'COOKED' | 'CANCELED' | 'SOLD_OUT' | string;
}

export interface OrderDto {
  status: 'WAIT_CONFIRM' | 'WAITING' | 'PENDING' | 'COMPLETED' | 'CANCELED' | string;
  customerPhone: string;
  customerName: string;
  createdAt: string;
  orderDetailDtos: OrderDetailDto[];
}

export interface ApiResponse<T> {
  message?: string;
  body: T;
}

/**
 * Request POST /api/order
 * Method create in OrderController (order-api.md)
 */
export async function create(request: OrderCreateRequest): Promise<OrderEntity> {
  const url = '/api/order';
  const response = await fetchWithAuth(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const errJson = await response.json().catch(() => null);
    throw new Error(
      errJson?.message || `Lỗi máy chủ (${response.status}) khi gửi yêu cầu đặt món.`
    );
  }

  const result: ApiResponse<OrderEntity> = await response.json();
  return result.body;
}

// Alias for backwards compatibility
export const createOrderApi = create;

/**
 * Request GET /api/order/table?tableId=...&floorId=...&restaurantId=...
 * as specified in order-api.md
 */
export async function fetchOrdersByTable(
  tableId: number,
  floorId: number,
  restaurantId: number
): Promise<OrderDto[]> {
  const params = new URLSearchParams({
    tableId: String(tableId),
    floorId: String(floorId),
    restaurantId: String(restaurantId),
  });

  const url = `/api/order/table?${params.toString()}`;
  const response = await fetchWithAuth(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Lỗi máy chủ (${response.status}) khi lấy danh sách đơn món tại bàn.`);
  }

  const result: ApiResponse<OrderDto[]> = await response.json();
  return result.body || [];
}

/**
 * Request GET /order/api/order/{id}
 * Method findByIdDto in OrderController (order-api.md)
 */
export async function fetchOrderById(id: number): Promise<OrderDto> {
  const url = `/order/api/order/${id}`;
  const response = await fetchWithAuth(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    const fallbackUrl = `/api/order/${id}`;
    const fbResponse = await fetchWithAuth(fallbackUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });

    if (!fbResponse.ok) {
      const errJson = await fbResponse.json().catch(() => null);
      throw new Error(
        errJson?.message || `Lỗi máy chủ (${response.status}) khi lấy chi tiết đơn hàng #${id}.`
      );
    }
    const fbResult: ApiResponse<OrderDto> = await fbResponse.json();
    return fbResult.body;
  }

  const result: ApiResponse<OrderDto> = await response.json();
  return result.body;
}

/**
 * Request GET /order/api/order/customer/{customerPhone}
 * Method findByCustomerPhone in OrderController (order-api.md)
 */
export async function fetchOrdersByCustomerPhone(customerPhone: string): Promise<OrderDto[]> {
  const cleanPhone = customerPhone.replace(/\s+/g, '');
  const url = `/order/api/order/customer/${encodeURIComponent(cleanPhone)}`;
  const response = await fetchWithAuth(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    const fallbackUrl = `/api/order/customer/${encodeURIComponent(cleanPhone)}`;
    const fbResponse = await fetchWithAuth(fallbackUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });

    if (!fbResponse.ok) {
      const errJson = await fbResponse.json().catch(() => null);
      throw new Error(
        errJson?.message || `Lỗi máy chủ (${response.status}) khi lấy danh sách đơn món của khách hàng.`
      );
    }
    const fbResult: ApiResponse<OrderDto[]> = await fbResponse.json();
    return fbResult.body || [];
  }

  const result: ApiResponse<OrderDto[]> = await response.json();
  return result.body || [];
}


