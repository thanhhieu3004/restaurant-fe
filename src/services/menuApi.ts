import type { Category, Food, Combo, ComboDetail } from '../types/food';
import { fetchWithAuth } from './apiClient';

export interface ApiFetchResult<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface FoodPageFetchResult {
  success: boolean;
  data?: Food[];
  totalPages?: number;
  totalElements?: number;
  page?: number;
  size?: number;
  error?: string;
}

const BASE_URL = '/menu/api';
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
 * Normalizes Category objects from Spring Boot CategoryEntity
 * CategoryEntity: { id: Long, name: String, status: String, createdAt: Instant, updatedAt: Instant }
 */
export function normalizeCategory(item: any): Category {
  return {
    id: Number(item.id || item.categoryId || 0),
    name: String(item.name || ''),
    status: item.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
    createdAt: item.createdAt || item.created_at || new Date().toISOString(),
    updatedAt: item.updatedAt || item.updated_at || new Date().toISOString(),
  };
}

/**
 * Normalizes Food objects from Spring Boot entities or API response
 */
export function normalizeFood(item: any): Food {
  let status: 'AVAILABLE' | 'OUT_OF_STOCK' | 'INACTIVE' = 'AVAILABLE';
  const rawStatus = String(item.status || '').toUpperCase();
  if (rawStatus === 'OUT_OF_STOCK' || rawStatus === 'BLOCKED' || rawStatus === 'UNAVAILABLE') {
    status = 'OUT_OF_STOCK';
  } else if (rawStatus === 'INACTIVE' || rawStatus === 'DELETED') {
    status = 'INACTIVE';
  } else if (rawStatus === 'AVAILABLE' || rawStatus === 'ACTIVE') {
    status = 'AVAILABLE';
  }

  return {
    id: Number(item.id || item.foodId || 0),
    name: String(item.name || 'Món ăn'),
    price: Number(item.price || 0),
    url: String(item.url || item.imageUrl || item.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=300'),
    categoryId: Number(item.categoryId || item.category_id || 1),
    status,
    createdAt: item.createdAt || item.created_at || new Date().toISOString(),
    updatedAt: item.updatedAt || item.updated_at || new Date().toISOString(),
  };
}

/**
 * Normalizes Combo objects
 */
export function normalizeCombo(item: any): Combo {
  return {
    id: Number(item.id || item.comboId || 0),
    name: String(item.name || 'Combo'),
    status: item.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
    createdAt: item.createdAt || item.created_at || new Date().toISOString(),
    updatedAt: item.updatedAt || item.updated_at || new Date().toISOString(),
  };
}

/**
 * Normalizes ComboDetail objects
 */
export function normalizeComboDetail(item: any): ComboDetail {
  return {
    foodId: Number(item.foodId || item.food_id || (item.id && item.id.foodId) || 0),
    comboId: Number(item.comboId || item.combo_id || (item.id && item.id.comboId) || 0),
    createdAt: item.createdAt || item.created_at || new Date().toISOString(),
  };
}

/* =========================================================================
   Category CRUD APIs (Strictly matching CategoryController in menu-api.md)
   ========================================================================= */

/**
 * GET /menu/api/category
 * Spring Boot: CategoryController.findAll() -> ResponseEntity<ApiResponse<List<CategoryEntity>>>
 */
export const fetchCategoriesFromApi = async (): Promise<ApiFetchResult<Category[]>> => {
  try {
    const res = await fetchWithAuth(`${BASE_URL}/category`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });

    const json = await res.json().catch(() => null);

    if (!res.ok) {
      const errorMsg = json?.message || `Lỗi tải danh mục (HTTP ${res.status})`;
      return { success: false, error: errorMsg };
    }

    const rawList = Array.isArray(json?.body)
      ? json.body
      : Array.isArray(json?.data)
      ? json.data
      : Array.isArray(json)
      ? json
      : [];

    return {
      success: true,
      data: rawList.map(normalizeCategory),
      message: json?.message || 'Lấy danh sách danh mục thành công',
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Không thể kết nối tới máy chủ để tải danh mục món ăn.',
    };
  }
};

/**
 * GET /menu/api/category/{id}
 * Spring Boot: CategoryController.findById(@PathVariable Long id) -> ResponseEntity<ApiResponse<CategoryEntity>>
 */
export const fetchCategoryByIdApi = async (id: number): Promise<ApiFetchResult<Category>> => {
  try {
    const res = await fetchWithAuth(`${BASE_URL}/category/${id}`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });

    const json = await res.json().catch(() => null);

    if (!res.ok) {
      const errorMsg = json?.message || `Không tìm thấy danh mục #${id} (HTTP ${res.status})`;
      return { success: false, error: errorMsg };
    }

    const raw = json?.body || json?.data || json;
    return {
      success: true,
      data: normalizeCategory(raw),
      message: json?.message || 'Lấy danh mục thành công',
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || `Không thể tải chi tiết danh mục #${id}`,
    };
  }
};

/**
 * POST /menu/api/category
 * Spring Boot: CategoryController.create(@RequestBody CategoryCreateRequest request) -> ResponseEntity<ApiResponse<CategoryEntity>>
 * Request: { name: String }
 */
export const createCategoryApi = async (name: string): Promise<ApiFetchResult<Category>> => {
  try {
    const res = await fetchWithAuth(`${BASE_URL}/category`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ name }),
    });

    const json = await res.json().catch(() => null);

    if (!res.ok) {
      const errorMsg = json?.message || `Lỗi tạo danh mục (HTTP ${res.status})`;
      return { success: false, error: errorMsg };
    }

    const raw = json?.body || json?.data || json;
    return {
      success: true,
      data: normalizeCategory(raw),
      message: json?.message || 'Tạo danh mục thành công',
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Không thể kết nối đến máy chủ để tạo danh mục.',
    };
  }
};

/**
 * PUT /menu/api/category/{id}
 * Spring Boot: CategoryController.update(@RequestBody CategoryUpdateRequest request, @PathVariable Long id) -> ResponseEntity<ApiResponse<CategoryEntity>>
 * Request: { name: String }
 */
export const updateCategoryApi = async (id: number, name: string): Promise<ApiFetchResult<Category>> => {
  try {
    const res = await fetchWithAuth(`${BASE_URL}/category/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ name }),
    });

    const json = await res.json().catch(() => null);

    if (!res.ok) {
      const errorMsg = json?.message || `Lỗi cập nhật danh mục (HTTP ${res.status})`;
      return { success: false, error: errorMsg };
    }

    const raw = json?.body || json?.data || json;
    return {
      success: true,
      data: normalizeCategory(raw),
      message: json?.message || 'Sửa danh mục thành công',
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Không thể kết nối đến máy chủ để cập nhật danh mục.',
    };
  }
};

/**
 * DELETE /menu/api/category/{categoryId}
 * Spring Boot: CategoryController.delete(@PathVariable Long categoryId) -> ResponseEntity<ApiResponse<Void>>
 */
export const deleteCategoryApi = async (categoryId: number): Promise<ApiFetchResult<void>> => {
  try {
    const res = await fetchWithAuth(`${BASE_URL}/category/${categoryId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });

    const json = await res.json().catch(() => null);

    if (!res.ok) {
      const errorMsg = json?.message || `Lỗi xóa danh mục (HTTP ${res.status})`;
      return { success: false, error: errorMsg };
    }

    return {
      success: true,
      message: json?.message || 'Xóa danh mục thành công',
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Không thể kết nối đến máy chủ để xóa danh mục.',
    };
  }
};

/* =========================================================================
   Food & Combo APIs (Proxy to Gateway or local state)
   ========================================================================= */

export const fetchFoodsFromApi = async (): Promise<ApiFetchResult<Food[]>> => {
  try {
    const res = await fetchWithAuth(`${BASE_URL}/food`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });
    if (!res.ok) return { success: false, error: `HTTP ${res.status}` };
    const json = await res.json();
    const rawList = Array.isArray(json?.body)
      ? json.body
      : Array.isArray(json?.body?.content)
      ? json.body.content
      : Array.isArray(json?.data)
      ? json.data
      : Array.isArray(json)
      ? json
      : [];

    return {
      success: true,
      data: rawList.map(normalizeFood),
      message: json?.message,
    };
  } catch (err: any) {
    return { success: false, error: err?.message || String(err) };
  }
};

export const fetchFoodsByCategoryIdApi = async (categoryId: number): Promise<ApiFetchResult<Food[]>> => {
  try {
    const res = await fetchWithAuth(`${BASE_URL}/food/category/${categoryId}`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });
    if (!res.ok) return { success: false, error: `HTTP ${res.status}` };
    const json = await res.json();
    const rawList = Array.isArray(json?.body) ? json.body : Array.isArray(json) ? json : [];
    return {
      success: true,
      data: rawList.map(normalizeFood),
    };
  } catch (err: any) {
    return { success: false, error: err?.message || String(err) };
  }
};

export * from './foodApi';
export * from './comboApi';

export interface ComboApiFetchResult {
  success: boolean;
  combos?: Combo[];
  comboDetails?: ComboDetail[];
  error?: string;
}

export const fetchCombosFromApi = async (): Promise<ComboApiFetchResult> => {
  try {
    const res = await fetchWithAuth(`${BASE_URL}/combo`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });
    if (!res.ok) return { success: false, error: `HTTP ${res.status}` };
    const json = await res.json();
    const rawList = Array.isArray(json?.body) ? json.body : Array.isArray(json) ? json : [];

    const combos = rawList.map(normalizeCombo);
    const comboDetails: ComboDetail[] = [];

    rawList.forEach((rawCombo: any) => {
      const details = rawCombo.comboDetailDtos || rawCombo.details || rawCombo.comboDetails;
      if (Array.isArray(details)) {
        details.forEach((dt: any) => {
          comboDetails.push(
            normalizeComboDetail({
              comboId: dt.comboId || rawCombo.id,
              foodId: dt.foodId,
              createdAt: dt.createdAt,
            })
          );
        });
      }
    });

    return { success: true, combos, comboDetails };
  } catch (err: any) {
    return { success: false, error: err?.message || String(err) };
  }
};

export interface FullMenuApiResult {
  success: boolean;
  isUsingApiData: boolean;
  categories?: Category[];
  foods?: Food[];
  combos?: Combo[];
  comboDetails?: ComboDetail[];
  error?: string;
}

export const fetchMenuFromBackendApi = async (_includeCombos = false): Promise<FullMenuApiResult> => {
  const catRes = await fetchCategoriesFromApi();

  if (catRes.success) {
    return {
      success: true,
      isUsingApiData: true,
      categories: catRes.data || [],
    };
  }

  return {
    success: false,
    isUsingApiData: false,
    error: catRes.error || 'Không kết nối được Backend Category API tại /menu/api/category',
  };
};
