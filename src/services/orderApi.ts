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
  floorId?: number;
  restaurantId?: number;
}

export interface OrderUpdateRequest {
  id: number;
  customerPhone: string;
  customerName: string;
  totalPrice: number;
  foods: Food[];
  tableId: number;
  floorId?: number;
  restaurantId?: number;
  status?: string;
  employeerId?: string;
}

export interface OrderDetailDto {
  foodName: string;
  quantity: number;
  currentPrice: number;
  status: 'WAIT_CONFIRM' | 'COOKING' | 'COOKED' | 'SOLD_OUT' | 'CANCELED' | string;
}

export interface OrderDto {
  id: number;
  status: 'WAIT_CONFIRM' | 'COOKING' | 'COOKED' | 'PENDING' | 'COMPLETED' | 'WAITING' | 'CANCELED' | string;
  restaurantId?: number;
  floorId?: number;
  tableId?: number;
  customerPhone: string;
  customerName: string;
  createdAt: string;
  totalPrice?: number;
  orderDetailDtos: OrderDetailDto[];
}

export interface SpringPage<T> {
  content: T[];
  totalPages: number;
  totalElements: number;
  size: number;
  number: number;
  first?: boolean;
  last?: boolean;
  empty?: boolean;
}

export interface ApiResponse<T> {
  message?: string;
  body: T;
}

/**
 * Request GET /order/api/order
 * Method findAllDto in OrderController (order-api.md)
 * Returns List<OrderDto> from backend
 */
export async function findAllOrdersApi(): Promise<OrderDto[]> {
  const url = '/order/api/order';
  const response = await fetchWithAuth(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    const errJson = await response.json().catch(() => null);
    throw new Error(
      errJson?.message || `Lỗi máy chủ (${response.status}) khi lấy danh sách đơn hàng.`
    );
  }

  const result = await response.json();
  if (Array.isArray(result)) return result;
  if (result?.body) {
    if (Array.isArray(result.body)) return result.body;
    if (Array.isArray(result.body.content)) return result.body.content;
  }
  return [];
}

/**
 * Request POST /order/api/order
 * Method create in OrderController (order-api.md)
 * @PostMapping
 * public ResponseEntity<ApiResponse<OrderDto>> create(@RequestBody OrderCreateRequest request)
 */
export async function create(request: OrderCreateRequest): Promise<OrderDto> {
  const url = '/order/api/order';
  const response = await fetchWithAuth(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(request),
  });

  const responseJson: ApiResponse<OrderDto> | null = await response.json().catch(() => null);

  if (!response.ok) {
    const errorMessage =
      responseJson?.message ||
      `Lỗi máy chủ (${response.status}) khi gửi yêu cầu đặt món.`;
    throw new Error(errorMessage);
  }

  if (responseJson && responseJson.body) {
    return responseJson.body;
  }

  if (responseJson?.message) {
    throw new Error(responseJson.message);
  }

  throw new Error('Máy chủ không trả về thông tin đơn món vừa tạo.');
}

// Alias for backwards compatibility
export const createOrderApi = create;

/**
 * Request PUT /order/api/order
 * Method update in OrderController (order-api.md)
 */
export async function updateOrderApi(request: OrderUpdateRequest): Promise<OrderDto> {
  const url = '/order/api/order';
  const response = await fetchWithAuth(url, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const errJson = await response.json().catch(() => null);
    throw new Error(
      errJson?.message || `Lỗi máy chủ (${response.status}) khi cập nhật đơn món.`
    );
  }

  const result: ApiResponse<OrderDto> = await response.json();
  return result.body;
}

/**
 * Request to cancel an order: updates order status to CANCELED via PUT /order/api/order
 * Persists the order in the database with status CANCELED instead of hard-deleting it.
 */
export async function cancelOrderApi(request: OrderUpdateRequest): Promise<OrderDto> {
  return updateOrderApi({
    ...request,
    status: 'CANCELED',
    foods: (request.foods || []).map((f) => ({
      ...f,
      status: 'CANCELED',
    })),
  });
}

/**
 * Request DELETE /order/api/order/{id}
 * Method delete in OrderController (order-api.md)
 */
export async function deleteOrderApi(id: number): Promise<boolean> {
  const url = `/order/api/order/${id}`;
  const response = await fetchWithAuth(url, {
    method: 'DELETE',
    headers: {
      Accept: 'application/json',
    },
  });

  const errJson = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      errJson?.message || `Lỗi máy chủ (${response.status}) khi xóa đơn hàng #${id}.`
    );
  }

  return errJson?.body ?? true;
}

/**
 * Request POST /order/api/order/complete/{id}
 * Method completeOrder in OrderController (order-api.md)
 */
export async function completeOrderApi(id: number): Promise<boolean> {
  const url = `/order/api/order/complete/${id}`;
  const response = await fetchWithAuth(url, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
    },
  });

  const errJson = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      errJson?.message || `Lỗi máy chủ (${response.status}) khi hoàn thành đơn hàng #${id}.`
    );
  }

  return errJson?.body ?? true;
}

/**
 * Request POST /order/api/order/confirm?orderId=...
 * Method confirm in OrderController (order-api.md):
 * @PostMapping("/confirm")
 * public ResponseEntity<?> confirm(@RequestParam("orderId") Long orderId)
 */
export async function confirmOrderApi(orderId: number): Promise<boolean> {
  const params = new URLSearchParams({
    orderId: String(orderId),
  });
  const url = `/order/api/order/confirm?${params.toString()}`;
  const response = await fetchWithAuth(url, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
    },
  });

  const result = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      result?.message || `Lỗi máy chủ (${response.status}) khi xác nhận đơn món #${orderId}.`
    );
  }

  return result?.body ?? true;
}

/**
 * Request GET /order/api/order/pay?tableId=...
 * Method findOrderToPayByTable in OrderController (order-api.md)
 */
export async function fetchOrderToPayByTableApi(
  tableId: number,
  restaurantId?: number,
  floorId?: number
): Promise<OrderDto[]> {
  const params = new URLSearchParams({
    tableId: String(tableId),
  });
  if (restaurantId) params.append('restaurantId', String(restaurantId));
  if (floorId) params.append('floorId', String(floorId));

  const url = `/order/api/order/pay?${params.toString()}`;
  const response = await fetchWithAuth(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    const errJson = await response.json().catch(() => null);
    throw new Error(
      errJson?.message || `Lỗi máy chủ (${response.status}) khi lấy thông tin thanh toán đơn hàng tại bàn.`
    );
  }

  const result = await response.json();
  if (Array.isArray(result)) return result;
  if (result.body) {
    return Array.isArray(result.body) ? result.body : [result.body];
  }
  return [];
}

/**
 * Request GET /order/api/order/table?tableId=...&floorId=...&restaurantId=...
 * as specified in order-api.md
 */
export async function fetchOrdersByTable(
  tableId: number,
  floorId?: number,
  restaurantId?: number
): Promise<OrderDto[]> {
  const params = new URLSearchParams({
    tableId: String(tableId),
  });
  if (floorId !== undefined && floorId !== null) params.append('floorId', String(floorId));
  if (restaurantId !== undefined && restaurantId !== null) params.append('restaurantId', String(restaurantId));

  const url = `/order/api/order/table?${params.toString()}`;
  const response = await fetchWithAuth(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    const errJson = await response.json().catch(() => null);
    throw new Error(
      errJson?.message || `Lỗi máy chủ (${response.status}) khi lấy danh sách đơn món tại bàn.`
    );
  }

  const result = await response.json().catch(() => ({ body: [] }));
  if (Array.isArray(result)) return result;
  if (result && Array.isArray(result.body)) return result.body;
  return [];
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
    const errJson = await response.json().catch(() => null);
    throw new Error(
      errJson?.message || `Lỗi máy chủ (${response.status}) khi lấy chi tiết đơn hàng #${id}.`
    );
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
    const errJson = await response.json().catch(() => null);
    throw new Error(
      errJson?.message || `Lỗi máy chủ (${response.status}) khi lấy danh sách đơn món của khách hàng.`
    );
  }

  const result: ApiResponse<OrderDto[]> = await response.json();
  return result.body || [];
}
