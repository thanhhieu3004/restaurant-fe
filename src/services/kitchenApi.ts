import type { DetailStatus, FoodOrderStatus } from '../types/order';
import { fetchWithAuth } from './apiClient';

export interface FoodOrderDetailId {
  foodOrderId: number;
  foodId: number;
  orderId: number;
}

export interface FoodOrderDetailEntity {
  id: FoodOrderDetailId;
  foodName: string;
  quantity: number;
  price: number;
  status: DetailStatus;
}

export interface FoodOrderDetailDto {
  foodName: string;
  foodId: number;
  foodOrderId: number;
  quantity: number;
  status: DetailStatus;
  price?: number;
}

export interface FoodOrderDto {
  id: number;
  status: FoodOrderStatus;
  tableId: number;
  floorId: number;
  restaurantId: number;
  orderId: number;
  createdAt: string;
  updatedAt: string;
  lDetailDtos: FoodOrderDetailDto[];
}

export interface ApiResponse<T> {
  message: string;
  body: T;
}

export interface ApiFetchResult<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

const BASE_URL = '/kitchen/api/food-order';

function getAuthHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  try {
    const token =
      localStorage.getItem('restaurant_os_auth_token') ||
      localStorage.getItem('access_token') ||
      localStorage.getItem('token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  } catch (err) {
    console.warn('Could not read auth token from localStorage', err);
  }

  return headers;
}

/**
 * POST /kitchen/api/food-order/detail/cook?foodOrderId={foodOrderId}&foodId={foodId}&orderId={orderId}
 * Cập nhật trạng thái nấu xong món ăn
 */
export const cookFoodApi = async (
  foodOrderId: number,
  foodId: number,
  orderId: number
): Promise<ApiFetchResult<FoodOrderDetailEntity>> => {
  try {
    const params = new URLSearchParams({
      foodOrderId: String(foodOrderId),
      foodId: String(foodId),
      orderId: String(orderId),
    });

    const res = await fetchWithAuth(`${BASE_URL}/detail/cook?${params.toString()}`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });

    const json: ApiResponse<FoodOrderDetailEntity> = await res.json().catch(() => null as any);

    if (!res.ok) {
      const errorMsg = json?.message || `Lỗi cập nhật trạng thái nấu xong (HTTP ${res.status})`;
      return { success: false, error: errorMsg };
    }

    if (json && typeof json.body === 'boolean' && json.body === false) {
      return { success: false, error: json.message || 'Cập nhật trạng thái nấu xong thất bại' };
    }

    return {
      success: true,
      data: json?.body,
      message: json?.message || 'Món ăn đã nấu xong',
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Không thể kết nối tới máy chủ để cập nhật trạng thái nấu xong.',
    };
  }
};

/**
 * POST /kitchen/api/food-order/detail/sold-out?foodOrderId={foodOrderId}&foodId={foodId}&orderId={orderId}
 * Cập nhật trạng thái hết món
 */
export const soldOutFoodApi = async (
  foodOrderId: number,
  foodId: number,
  orderId: number
): Promise<ApiFetchResult<FoodOrderDetailEntity>> => {
  try {
    const params = new URLSearchParams({
      foodOrderId: String(foodOrderId),
      foodId: String(foodId),
      orderId: String(orderId),
    });

    const res = await fetchWithAuth(`${BASE_URL}/detail/sold-out?${params.toString()}`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });

    const json: ApiResponse<FoodOrderDetailEntity> = await res.json().catch(() => null as any);

    if (!res.ok) {
      const errorMsg = json?.message || `Lỗi cập nhật trạng thái hết món (HTTP ${res.status})`;
      return { success: false, error: errorMsg };
    }

    if (json && typeof json.body === 'boolean' && json.body === false) {
      return { success: false, error: json.message || 'Cập nhật trạng thái hết món thất bại' };
    }

    return {
      success: true,
      data: json?.body,
      message: json?.message || 'Cập nhật trạng thái hết món thành công',
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Không thể kết nối tới máy chủ để cập nhật trạng thái hết món.',
    };
  }
};

/**
 * GET /kitchen/api/food-order/restaurant/{restaurantId}
 * Lấy danh sách đơn bếp theo nhà hàng
 */
export const fetchFoodOrdersByRestaurantApi = async (
  restaurantId: number
): Promise<ApiFetchResult<FoodOrderDto[]>> => {
  try {
    const res = await fetchWithAuth(`${BASE_URL}/restaurant/${restaurantId}`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });

    const json: ApiResponse<FoodOrderDto[]> = await res.json().catch(() => null as any);

    if (!res.ok) {
      const errorMsg = json?.message || `Lỗi lấy danh sách đơn bếp theo nhà hàng (HTTP ${res.status})`;
      return { success: false, error: errorMsg };
    }

    const rawList = Array.isArray(json?.body)
      ? json.body
      : Array.isArray((json as any)?.data)
      ? (json as any).data
      : Array.isArray(json)
      ? json
      : [];

    return {
      success: true,
      data: rawList,
      message: json?.message || 'Lấy danh sách đơn bếp theo nhà hàng thành công',
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Không thể kết nối tới máy chủ để lấy danh sách đơn bếp.',
    };
  }
};

