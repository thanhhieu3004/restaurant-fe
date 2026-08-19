import type { Food, FoodStatus } from '../types/food';
import { fetchWithAuth } from './apiClient';

export interface FoodEntity {
  id: number;
  name: string;
  price: number;
  url: string;
  categoryId: number;
  status: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiResponse<T> {
  message: string;
  body: T;
}

export interface FoodCreateRequest {
  name: string;
  price: number;
  url: string;
  categoryId: number;
  status?: FoodStatus;
}

export interface FoodUpdateRequest {
  name: string;
  price: number;
  url: string;
  categoryId: number;
  status?: FoodStatus;
}

export interface ApiFetchResult<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

const BASE_URL = '/menu/api/food';
const TOKEN_STORAGE_KEY = 'restaurant_os_auth_token';

function getAuthHeaders(): HeadersInit {
  const headers: Record<string, string> = {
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
 * Normalizes Food objects from Spring Boot FoodEntity or API response
 */
export function normalizeFood(item: any): Food {
  let status: FoodStatus = 'ACTIVE';
  const rawStatus = String(item?.status || '').toUpperCase();
  if (rawStatus === 'INACTIVE' || rawStatus === 'DELETED' || rawStatus === 'OUT_OF_STOCK' || rawStatus === 'BLOCKED' || rawStatus === 'UNAVAILABLE') {
    status = 'INACTIVE';
  } else if (rawStatus === 'ACTIVE' || rawStatus === 'AVAILABLE') {
    status = 'ACTIVE';
  }

  return {
    id: Number(item?.id || item?.foodId || 0),
    name: String(item?.name || 'Món ăn'),
    price: Number(item?.price || 0),
    url: String(item?.url || item?.imageUrl || item?.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80'),
    categoryId: Number(item?.categoryId || item?.category_id || 1),
    status,
    createdAt: item?.createdAt || item?.created_at || new Date().toISOString(),
    updatedAt: item?.updatedAt || item?.updated_at || new Date().toISOString(),
  };
}

/**
 * GET /menu/api/food
 * Spring Boot: FoodController.getAllFoods() -> ResponseEntity<ApiResponse<List<FoodEntity>>>
 */
export const getAllFoodsApi = async (): Promise<ApiFetchResult<Food[]>> => {
  try {
    const res = await fetchWithAuth(BASE_URL, {
      method: 'GET',
      headers: getAuthHeaders(),
    });

    const json: ApiResponse<any> = await res.json().catch(() => null as any);

    if (!res.ok) {
      const errorMsg = json?.message || `Lỗi tải danh sách món ăn (HTTP ${res.status})`;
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
      data: rawList.map(normalizeFood),
      message: json?.message || 'Lấy danh sách tất cả món ăn thành công',
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Không thể kết nối tới máy chủ để tải danh sách món ăn.',
    };
  }
};

/**
 * GET /menu/api/food/category/{id}
 * Spring Boot: FoodController.getAllFoods(@PathVariable Long id) / findByCategoryId -> ResponseEntity<ApiResponse<List<FoodEntity>>>
 */
export const getFoodsByCategoryIdApi = async (categoryId: number): Promise<ApiFetchResult<Food[]>> => {
  try {
    const res = await fetchWithAuth(`${BASE_URL}/category/${categoryId}`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });

    const json: ApiResponse<any> = await res.json().catch(() => null as any);

    if (!res.ok) {
      const errorMsg = json?.message || `Lỗi tải món ăn theo danh mục #${categoryId} (HTTP ${res.status})`;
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
      data: rawList.map(normalizeFood),
      message: json?.message || 'Lấy danh sách món ăn theo danh mục thành công',
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || `Không thể kết nối tới máy chủ để tải món ăn danh mục #${categoryId}.`,
    };
  }
};

/**
 * POST /menu/api/food
 * Spring Boot: FoodController.createFood(@RequestBody FoodCreateRequest request) -> ResponseEntity<ApiResponse<FoodEntity>>
 * Request: { name, price, url, categoryId, status }
 */
export const createFoodApi = async (request: FoodCreateRequest): Promise<ApiFetchResult<Food>> => {
  try {
    const res = await fetchWithAuth(BASE_URL, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        name: request.name.trim(),
        price: request.price,
        url: request.url.trim(),
        categoryId: request.categoryId,
        status: request.status || 'AVAILABLE',
      }),
    });

    const json: ApiResponse<any> = await res.json().catch(() => null as any);

    if (!res.ok) {
      const errorMsg = json?.message || `Lỗi tạo món ăn (HTTP ${res.status})`;
      return { success: false, error: errorMsg };
    }

    const rawFood = json?.body || (json as any)?.data || json;
    return {
      success: true,
      data: normalizeFood(rawFood),
      message: json?.message || 'Tạo món ăn thành công',
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Không thể kết nối tới máy chủ để tạo món ăn.',
    };
  }
};

/**
 * PUT /menu/api/food/{id}
 * Spring Boot: FoodController.update(@PathVariable Long foodId, @RequestBody FoodUpdateRequest request) -> ResponseEntity<ApiResponse<FoodEntity>>
 * Request: { name, price, url, categoryId, status }
 */
export const updateFoodApi = async (id: number, request: FoodUpdateRequest): Promise<ApiFetchResult<Food>> => {
  try {
    const res = await fetchWithAuth(`${BASE_URL}/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        name: request.name.trim(),
        price: request.price,
        url: request.url.trim(),
        categoryId: request.categoryId,
        status: request.status || 'AVAILABLE',
      }),
    });

    const json: ApiResponse<any> = await res.json().catch(() => null as any);

    if (!res.ok) {
      const errorMsg = json?.message || `Lỗi cập nhật món ăn #${id} (HTTP ${res.status})`;
      return { success: false, error: errorMsg };
    }

    const rawFood = json?.body || (json as any)?.data || json;
    return {
      success: true,
      data: normalizeFood(rawFood),
      message: json?.message || 'Cập nhật món ăn thành công',
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || `Không thể kết nối tới máy chủ để cập nhật món ăn #${id}.`,
    };
  }
};

/**
 * PUT /menu/api/food/delete/{id}
 * Spring Boot: FoodController.deleteFood(@PathVariable Long id) -> ResponseEntity<ApiResponse<FoodEntity>>
 */
export const deleteFoodApi = async (id: number): Promise<ApiFetchResult<Food>> => {
  try {
    const res = await fetchWithAuth(`${BASE_URL}/delete/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
    });

    const json: ApiResponse<any> = await res.json().catch(() => null as any);

    if (!res.ok) {
      const errorMsg = json?.message || `Lỗi xóa món ăn #${id} (HTTP ${res.status})`;
      return { success: false, error: errorMsg };
    }

    const rawFood = json?.body || (json as any)?.data || json;
    return {
      success: true,
      data: rawFood ? normalizeFood(rawFood) : undefined,
      message: json?.message || 'Xóa món ăn thành công',
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || `Không thể kết nối tới máy chủ để xóa món ăn #${id}.`,
    };
  }
};

/**
 * POST /menu/api/food/active/{foodId}
 * Spring Boot: FoodController.active(@PathVariable Long foodId) -> ResponseEntity<ApiResponse<?>>
 */
export const activeFoodApi = async (foodId: number): Promise<ApiFetchResult<Food>> => {
  try {
    const res = await fetchWithAuth(`${BASE_URL}/active/${foodId}`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });

    const json: ApiResponse<any> = await res.json().catch(() => null as any);

    if (!res.ok) {
      const errorMsg = json?.message || `Lỗi kích hoạt lại món ăn #${foodId} (HTTP ${res.status})`;
      return { success: false, error: errorMsg };
    }

    const rawFood = json?.body || (json as any)?.data;
    return {
      success: true,
      data: rawFood ? normalizeFood(rawFood) : undefined,
      message: json?.message || 'ACTIVE thành công',
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || `Không thể kết nối tới máy chủ để kích hoạt lại món ăn #${foodId}.`,
    };
  }
};

/**
 * POST /api/upload
 * Uploads an image file to the frontend server's public/uploads directory.
 * Returns the relative path URL (e.g. /uploads/food-1724000000.png)
 */
export const uploadImageApi = async (file: File): Promise<ApiFetchResult<string>> => {
  try {
    const formData = new FormData();
    formData.append('file', file);

    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch('/api/upload', {
      method: 'POST',
      headers,
      body: formData,
    });

    const json = await res.json().catch(() => null);

    if (!res.ok || !json?.success) {
      return {
        success: false,
        error: json?.message || 'Không thể tải hình ảnh lên máy chủ.',
      };
    }

    return {
      success: true,
      data: json.url,
      message: json.message || 'Tải và lưu ảnh thành công!',
    };
  } catch (err: any) {
    console.error('Upload image error:', err);
    return {
      success: false,
      error: err?.message || 'Lỗi kết nối máy chủ khi tải ảnh.',
    };
  }
};

