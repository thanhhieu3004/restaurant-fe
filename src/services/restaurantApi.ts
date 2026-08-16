import { fetchWithAuth } from './apiClient';
import type { RestaurantStatus } from '../types/restaurant';

export interface ApiResponse<T> {
  message: string;
  body: T;
}

export interface RestaurantCreateRequest {
  name: string;
  address: string;
  phone: string;
}

export interface RestaurantUpdateRequest {
  name: string;
  address: string;
  phone: string;
}

export interface RestaurantEntity {
  id: number;
  name: string;
  address: string;
  phone: string;
  status: RestaurantStatus;
  createdAt: string;
  updatedAt: string;
}

const TOKEN_STORAGE_KEY = 'restaurant_os_auth_token';

function getAuthHeaders(): HeadersInit {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  try {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  } catch (err) {
    console.warn('Could not read auth token from localStorage', err);
  }

  return headers;
}

/**
 * GET /restaurant/api/restaurant
 * Maps to findAllRestaurant() in RestaurantController behind API Gateway
 */
export async function findAllRestaurantsApi(): Promise<ApiResponse<RestaurantEntity[]>> {
  const response = await fetchWithAuth('/restaurant/api/restaurant', {
    method: 'GET',
    headers: getAuthHeaders(),
  });

  const contentType = response.headers.get('content-type');
  let data: any = null;
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const errorMessage =
      data?.message || `Lỗi máy chủ (${response.status}) khi lấy danh sách nhà hàng.`;
    throw new Error(errorMessage);
  }

  return data as ApiResponse<RestaurantEntity[]>;
}

/**
 * GET /restaurant/api/restaurant/{id}
 * Maps to getRestaurantById(@PathVariable Long id) in RestaurantController behind API Gateway
 */
export async function getRestaurantByIdApi(id: number): Promise<ApiResponse<RestaurantEntity>> {
  const response = await fetchWithAuth(`/restaurant/api/restaurant/${id}`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });

  const contentType = response.headers.get('content-type');
  let data: any = null;
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const errorMessage =
      data?.message || `Không thể lấy thông tin nhà hàng ID #${id} (${response.status}).`;
    throw new Error(errorMessage);
  }

  return data as ApiResponse<RestaurantEntity>;
}

/**
 * POST /restaurant/api/restaurant
 * Maps to createRestaurant(@RequestBody RestaurantCreateRequest request) in RestaurantController behind API Gateway
 */
export async function createRestaurantApi(
  request: RestaurantCreateRequest
): Promise<ApiResponse<RestaurantEntity>> {
  const response = await fetchWithAuth('/restaurant/api/restaurant', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({
      name: request.name.trim(),
      address: request.address.trim(),
      phone: request.phone.trim(),
    }),
  });

  const contentType = response.headers.get('content-type');
  let data: any = null;
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const errorMessage =
      data?.message || `Lỗi máy chủ (${response.status}) khi tạo nhà hàng mới.`;
    throw new Error(errorMessage);
  }

  return data as ApiResponse<RestaurantEntity>;
}

/**
 * PUT /restaurant/api/restaurant/{id}
 * Maps to updateRestaurant(@PathVariable Long id, @RequestBody RestaurantUpdateRequest request) in RestaurantController behind API Gateway
 */
export async function updateRestaurantApi(
  id: number,
  request: RestaurantUpdateRequest
): Promise<ApiResponse<RestaurantEntity>> {
  const response = await fetchWithAuth(`/restaurant/api/restaurant/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({
      name: request.name.trim(),
      address: request.address.trim(),
      phone: request.phone.trim(),
    }),
  });

  const contentType = response.headers.get('content-type');
  let data: any = null;
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const errorMessage =
      data?.message || `Lỗi máy chủ (${response.status}) khi cập nhật nhà hàng ID #${id}.`;
    throw new Error(errorMessage);
  }

  return data as ApiResponse<RestaurantEntity>;
}

/**
 * DELETE /restaurant/api/restaurant/{id}
 * Maps to deleteRestaurant(@PathVariable Long id) in RestaurantController behind API Gateway
 */
export async function deleteRestaurantApi(id: number): Promise<ApiResponse<null>> {
  const response = await fetchWithAuth(`/restaurant/api/restaurant/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });

  const contentType = response.headers.get('content-type');
  let data: any = null;
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const errorMessage =
      data?.message || `Lỗi máy chủ (${response.status}) khi xóa nhà hàng ID #${id}.`;
    throw new Error(errorMessage);
  }

  return data as ApiResponse<null>;
}

/**
 * PUT /restaurant/api/restaurant/active/{id}
 * Maps to active(@PathVariable Long id) in RestaurantController behind API Gateway
 */
export async function activateRestaurantApi(id: number): Promise<ApiResponse<null>> {
  const response = await fetchWithAuth(`/restaurant/api/restaurant/active/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
  });

  const contentType = response.headers.get('content-type');
  let data: any = null;
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const errorMessage =
      data?.message || `Lỗi máy chủ (${response.status}) khi kích hoạt lại nhà hàng ID #${id}.`;
    throw new Error(errorMessage);
  }

  return data as ApiResponse<null>;
}


