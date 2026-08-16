import { fetchWithAuth } from './apiClient';
import type { FloorStatus } from '../types/restaurant';

export interface ApiResponse<T> {
  message: string;
  body: T;
}

export interface FloorCreateRequest {
  index: number;
  restaurantId: number;
}

export interface FloorEntity {
  id: number;
  restaurantId: number;
  index: number;
  name?: string;
  status: FloorStatus;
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
 * GET /restaurant/api/floor/restaurant?restaurantId={restaurantId}
 * Maps to findByRestaurantId(@RequestParam Long restaurantId) in FloorController behind API Gateway (floor-api.md)
 */
export async function getFloorsByRestaurantApi(
  restaurantId: number
): Promise<ApiResponse<FloorEntity[]>> {
  const response = await fetchWithAuth(`/restaurant/api/floor/restaurant?restaurantId=${encodeURIComponent(restaurantId)}`, {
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
      data?.message || `Lỗi máy chủ (${response.status}) khi lấy danh sách lầu của nhà hàng #${restaurantId}.`;
    throw new Error(errorMessage);
  }

  return data as ApiResponse<FloorEntity[]>;
}

/**
 * GET /restaurant/api/floor
 * Maps to findAll() in FloorController behind API Gateway (floor-api.md)
 */
export async function getAllFloorsApi(): Promise<ApiResponse<FloorEntity[]>> {
  const response = await fetchWithAuth('/restaurant/api/floor', {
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
      data?.message || `Lỗi máy chủ (${response.status}) khi lấy tất cả danh sách lầu.`;
    throw new Error(errorMessage);
  }

  return data as ApiResponse<FloorEntity[]>;
}

/**
 * POST /restaurant/api/floor
 * Maps to createFloor(@RequestBody FloorCreateRequest request) in FloorController behind API Gateway
 */
export async function createFloorApi(
  request: FloorCreateRequest
): Promise<ApiResponse<FloorEntity>> {
  const response = await fetchWithAuth('/restaurant/api/floor', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({
      index: Number(request.index),
      restaurantId: Number(request.restaurantId),
    }),
  });

  const contentType = response.headers.get('content-type');
  let data: any = null;
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const errorMessage =
      data?.message || `Lỗi máy chủ (${response.status}) khi tạo lầu mới.`;
    throw new Error(errorMessage);
  }

  return data as ApiResponse<FloorEntity>;
}

/**
 * DELETE /restaurant/api/floor?restaurantId={restaurantId}&floorId={floorId}
 * Maps to delete(@RequestParam Long restaurantId, @RequestParam Long floorId) in FloorController behind API Gateway
 */
export async function deleteFloorApi(
  restaurantId: number,
  floorId: number
): Promise<ApiResponse<null>> {
  const response = await fetchWithAuth(
    `/restaurant/api/floor?restaurantId=${encodeURIComponent(restaurantId)}&floorId=${encodeURIComponent(floorId)}`,
    {
      method: 'DELETE',
      headers: getAuthHeaders(),
    }
  );

  const contentType = response.headers.get('content-type');
  let data: any = null;
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const errorMessage =
      data?.message || `Lỗi máy chủ (${response.status}) khi xóa lầu ID #${floorId} của nhà hàng #${restaurantId}.`;
    throw new Error(errorMessage);
  }

  return data as ApiResponse<null>;
}
