import type { Category, Food, Combo, ComboDetail } from '../types/food';

export interface ApiFetchResult<T> {
  success: boolean;
  data?: T;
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

/**
 * Extracts and normalizes arrays returned from Spring Boot REST controllers or API Gateway
 * Spring Boot ApiResponse format from menu-api.md: { message: string, body: T }
 */
function extractArray<T>(data: any): T[] {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.body)) return data.body;
  if (data.body && Array.isArray(data.body.content)) return data.body.content;
  if (Array.isArray(data.data)) return data.data;
  if (data.data && Array.isArray(data.data.content)) return data.data.content;
  if (Array.isArray(data.content)) return data.content;
  if (Array.isArray(data.result)) return data.result;
  if (typeof data === 'object') {
    const firstArray = Object.values(data).find((val) => Array.isArray(val));
    if (firstArray) return firstArray as T[];
  }
  return [];
}

/**
 * Normalizes Food objects from Spring Boot entities or API response
 */
function normalizeFood(item: any): Food {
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
    id: Number(item.id || item.foodId || Date.now()),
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
 * Normalizes Category objects
 */
function normalizeCategory(item: any): Category {
  return {
    id: Number(item.id || item.categoryId || Date.now()),
    name: String(item.name || 'Danh mục'),
    status: item.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
    createdAt: item.createdAt || item.created_at || new Date().toISOString(),
    updatedAt: item.updatedAt || item.updated_at || new Date().toISOString(),
  };
}

/**
 * Normalizes Combo objects
 */
function normalizeCombo(item: any): Combo {
  return {
    id: Number(item.id || item.comboId || Date.now()),
    name: String(item.name || 'Combo'),
    status: item.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
    createdAt: item.createdAt || item.created_at || new Date().toISOString(),
    updatedAt: item.updatedAt || item.updated_at || new Date().toISOString(),
  };
}

/**
 * Normalizes ComboDetail objects
 */
function normalizeComboDetail(item: any): ComboDetail {
  return {
    foodId: Number(item.foodId || item.food_id || (item.id && item.id.foodId) || 0),
    comboId: Number(item.comboId || item.combo_id || (item.id && item.id.comboId) || 0),
    createdAt: item.createdAt || item.created_at || new Date().toISOString(),
  };
}

/**
 * Fetch categories from GET /api/category (or /menu/api/category)
 */
export const fetchCategoriesFromApi = async (): Promise<ApiFetchResult<Category[]>> => {
  try {
    let res = await fetch(`${BASE_URL}/category`);
    if (!res.ok) {
      res = await fetch(`${BASE_URL}/categories`);
    }
    if (!res.ok) {
      res = await fetch(`/api/category`);
    }
    if (!res.ok) return { success: false, error: `HTTP ${res.status}` };
    const json = await res.json();
    const rawList = extractArray<any>(json);
    return { success: true, data: rawList.map(normalizeCategory) };
  } catch (err) {
    return { success: false, error: String(err) };
  }
};

/**
 * Fetch all foods from GET /api/food (or /menu/api/food)
 * Matches updated FoodController in menu-api.md:
 * @GetMapping
 * public ResponseEntity<ApiResponse<List<FoodEntity>>> getAllFoods()
 */
export const fetchFoodsFromApi = async (): Promise<ApiFetchResult<Food[]>> => {
  try {
    let res = await fetch(`${BASE_URL}/food`);
    if (!res.ok) {
      res = await fetch(`${BASE_URL}/foods`);
    }
    if (!res.ok) {
      res = await fetch(`/api/food`);
    }
    if (!res.ok) return { success: false, error: `HTTP ${res.status}` };
    const json = await res.json();
    const rawList = extractArray<any>(json);

    return {
      success: true,
      data: rawList.map(normalizeFood),
    };
  } catch (err) {
    return { success: false, error: String(err) };
  }
};

/**
 * Fetch foods by category ID from GET /api/food/category/{categoryId} (or /menu/api/food/category/{categoryId})
 * Matches FoodController in menu-api.md:
 * @GetMapping("/category/{id}")
 * public ResponseEntity<ApiResponse<List<FoodEntity>>> getAllFoods(@PathVariable Long categoryId)
 */
export const fetchFoodsByCategoryIdApi = async (categoryId: number): Promise<ApiFetchResult<Food[]>> => {
  try {
    let res = await fetch(`${BASE_URL}/food/category/${categoryId}`);
    if (!res.ok) {
      res = await fetch(`${BASE_URL}/foods/category/${categoryId}`);
    }
    if (!res.ok) {
      res = await fetch(`/api/food/category/${categoryId}`);
    }
    if (!res.ok) return { success: false, error: `HTTP ${res.status}` };
    const json = await res.json();
    const rawList = extractArray<any>(json);
    return {
      success: true,
      data: rawList.map(normalizeFood),
    };
  } catch (err) {
    return { success: false, error: String(err) };
  }
};

export interface ComboApiFetchResult {
  success: boolean;
  combos?: Combo[];
  comboDetails?: ComboDetail[];
  error?: string;
}

/**
 * Fetch combos & combo details from GET /api/combo (or /menu/api/combo)
 * Spring Boot controller returns List<ComboDto> inside ApiResponse.body
 * where each ComboDto contains `comboDetailDtos`
 */
export const fetchCombosFromApi = async (): Promise<ComboApiFetchResult> => {
  try {
    let res = await fetch(`${BASE_URL}/combo`);
    if (!res.ok) {
      res = await fetch(`${BASE_URL}/combos`);
    }
    if (!res.ok) {
      res = await fetch(`/api/combo`);
    }
    if (!res.ok) return { success: false, error: `HTTP ${res.status}` };
    const json = await res.json();
    const rawList = extractArray<any>(json);

    const combos = rawList.map(normalizeCombo);
    const comboDetails: ComboDetail[] = [];

    // Extract comboDetailDtos embedded inside each ComboDto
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
  } catch (err) {
    return { success: false, error: String(err) };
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

/**
 * Main aggregator function called on customer menu startup to load menu data from backend API
 * @param includeCombos If false (default), does NOT request combo API on startup
 */
export const fetchMenuFromBackendApi = async (includeCombos = false): Promise<FullMenuApiResult> => {
  // Fetch Category and Food endpoints (and optionally Combo endpoint if requested)
  const promises: [
    Promise<ApiFetchResult<Category[]>>,
    Promise<ApiFetchResult<Food[]>>,
    Promise<ComboApiFetchResult | { success: boolean; combos?: Combo[]; comboDetails?: ComboDetail[]; error?: string }>
  ] = [
    fetchCategoriesFromApi(),
    fetchFoodsFromApi(),
    includeCombos ? fetchCombosFromApi() : Promise.resolve({ success: true, combos: undefined, comboDetails: [] }),
  ];

  const [catRes, foodRes, comboRes] = await Promise.all(promises);

  const hasSuccess = catRes.success || foodRes.success || comboRes.success;

  if (!hasSuccess) {
    return {
      success: false,
      isUsingApiData: false,
      error: catRes.error || foodRes.error || comboRes.error || 'Không kết nối được API Gateway tại /menu/api/**',
    };
  }

  return {
    success: true,
    isUsingApiData: true,
    categories: catRes.success ? catRes.data : undefined,
    foods: foodRes.success ? foodRes.data : undefined,
    combos: comboRes.success ? comboRes.combos : undefined,
    comboDetails: comboRes.comboDetails || [],
  };
};

/* =========================================================================
   Category CRUD APIs (matching CategoryController in menu-api.md)
   ========================================================================= */

export const createCategoryApi = async (name: string): Promise<ApiFetchResult<Category>> => {
  try {
    const res = await fetch(`${BASE_URL}/category`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    const json = await res.json();
    if (!res.ok) return { success: false, error: json.message || `HTTP ${res.status}` };
    const raw = json.body || json.data || json;
    return { success: true, data: normalizeCategory(raw) };
  } catch (err) {
    return { success: false, error: String(err) };
  }
};

export const updateCategoryApi = async (id: number, name: string): Promise<ApiFetchResult<Category>> => {
  try {
    const res = await fetch(`${BASE_URL}/category/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    const json = await res.json();
    if (!res.ok) return { success: false, error: json.message || `HTTP ${res.status}` };
    const raw = json.body || json.data || json;
    return { success: true, data: normalizeCategory(raw) };
  } catch (err) {
    return { success: false, error: String(err) };
  }
};

export const deleteCategoryApi = async (id: number): Promise<ApiFetchResult<void>> => {
  try {
    const res = await fetch(`${BASE_URL}/category/${id}`, {
      method: 'DELETE',
    });
    const json = await res.json();
    if (!res.ok) return { success: false, error: json.message || `HTTP ${res.status}` };
    return { success: true };
  } catch (err) {
    return { success: false, error: String(err) };
  }
};

/* =========================================================================
   Food CRUD APIs (matching FoodController in menu-api.md)
   ========================================================================= */

export const createFoodApi = async (food: { url: string; price: number; categoryId: number }): Promise<ApiFetchResult<Food>> => {
  try {
    const res = await fetch(`${BASE_URL}/food`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(food),
    });
    const json = await res.json();
    if (!res.ok) return { success: false, error: json.message || `HTTP ${res.status}` };
    const raw = json.body || json.data || json;
    return { success: true, data: normalizeFood(raw) };
  } catch (err) {
    return { success: false, error: String(err) };
  }
};

export const updateFoodApi = async (id: number, food: { url: string; price: number; categoryId: number }): Promise<ApiFetchResult<Food>> => {
  try {
    const res = await fetch(`${BASE_URL}/food/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(food),
    });
    const json = await res.json();
    if (!res.ok) return { success: false, error: json.message || `HTTP ${res.status}` };
    const raw = json.body || json.data || json;
    return { success: true, data: normalizeFood(raw) };
  } catch (err) {
    return { success: false, error: String(err) };
  }
};

export const blockFoodApi = async (id: number): Promise<ApiFetchResult<Food>> => {
  try {
    const res = await fetch(`${BASE_URL}/food/block/${id}`, { method: 'PUT' });
    const json = await res.json();
    if (!res.ok) return { success: false, error: json.message || `HTTP ${res.status}` };
    const raw = json.body || json.data || json;
    return { success: true, data: normalizeFood(raw) };
  } catch (err) {
    return { success: false, error: String(err) };
  }
};

export const deleteFoodApi = async (id: number): Promise<ApiFetchResult<Food>> => {
  try {
    const res = await fetch(`${BASE_URL}/food/delete/${id}`, { method: 'PUT' });
    const json = await res.json();
    if (!res.ok) return { success: false, error: json.message || `HTTP ${res.status}` };
    const raw = json.body || json.data || json;
    return { success: true, data: normalizeFood(raw) };
  } catch (err) {
    return { success: false, error: String(err) };
  }
};

/* =========================================================================
   Combo CRUD APIs (matching ComboController in menu-api.md)
   ========================================================================= */

export const createComboApi = async (combo: { name: string; details: { foodId: number }[] }): Promise<ApiFetchResult<Combo>> => {
  try {
    const res = await fetch(`${BASE_URL}/combo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(combo),
    });
    const json = await res.json();
    if (!res.ok) return { success: false, error: json.message || `HTTP ${res.status}` };
    const raw = json.body || json.data || json;
    return { success: true, data: normalizeCombo(raw) };
  } catch (err) {
    return { success: false, error: String(err) };
  }
};

export const updateComboApi = async (id: number, combo: { name: string; details: { foodId: number }[] }): Promise<ApiFetchResult<Combo>> => {
  try {
    const res = await fetch(`${BASE_URL}/combo/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(combo),
    });
    const json = await res.json();
    if (!res.ok) return { success: false, error: json.message || `HTTP ${res.status}` };
    const raw = json.body || json.data || json;
    return { success: true, data: normalizeCombo(raw) };
  } catch (err) {
    return { success: false, error: String(err) };
  }
};

export const deleteComboApi = async (id: number): Promise<ApiFetchResult<void>> => {
  try {
    const res = await fetch(`${BASE_URL}/combo/${id}`, { method: 'DELETE' });
    const json = await res.json();
    if (!res.ok) return { success: false, error: json.message || `HTTP ${res.status}` };
    return { success: true };
  } catch (err) {
    return { success: false, error: String(err) };
  }
};

