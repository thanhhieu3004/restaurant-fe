import { fetchWithAuth } from './apiClient';

export interface ApiResponse<T> {
  message: string;
  body: T;
}

export interface ComboDetailDto {
  comboId: number;
  foodId: number;
  createdAt?: string;
}

export interface ComboDto {
  id: number;
  name: string;
  createdAt?: string;
  updatedAt?: string;
  comboDetailDtos?: ComboDetailDto[];
}

export interface ComboDetailRequest {
  comboId?: number;
  foodId: number;
}

export interface ComboCreateRequest {
  name: string;
  details: ComboDetailRequest[];
}

export interface ComboUpdateRequest {
  comboId: number;
  name: string;
  details: ComboDetailRequest[];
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
 * GET /menu/api/combo (or /api/combo)
 * Maps to getCombosDto() in ComboController behind API Gateway
 * Response: ResponseEntity<ApiResponse<List<ComboDto>>>
 */
export async function getCombosDtoApi(): Promise<ApiResponse<ComboDto[]>> {
  const response = await fetchWithAuth('/menu/api/combo', {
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
      data?.message || `Lỗi máy chủ (${response.status}) khi lấy danh sách combo.`;
    throw new Error(errorMessage);
  }

  // Handle case where body might be returned directly or inside body property
  const body = Array.isArray(data?.body)
    ? data.body
    : Array.isArray(data?.data)
    ? data.data
    : Array.isArray(data)
    ? data
    : [];

  return {
    message: data?.message || 'Lấy danh sách combo thành công',
    body,
  };
}

/**
 * POST /menu/api/combo (or /api/combo)
 * Maps to createCombo(@RequestBody ComboCreateRequest request) in ComboController behind API Gateway
 * Request: { name: string, details: ComboDetailRequest[] }
 * Response: ResponseEntity<ApiResponse<ComboDto>>
 */
export async function createComboApi(
  request: ComboCreateRequest
): Promise<ApiResponse<ComboDto>> {
  const response = await fetchWithAuth('/menu/api/combo', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({
      name: request.name.trim(),
      details: request.details || [],
    }),
  });

  const contentType = response.headers.get('content-type');
  let data: any = null;
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const errorMessage =
      data?.message || `Lỗi máy chủ (${response.status}) khi tạo combo mới.`;
    throw new Error(errorMessage);
  }

  return data as ApiResponse<ComboDto>;
}

/**
 * PUT /menu/api/combo
 * Maps to update(@RequestBody ComboUpdateRequest request) in ComboController behind API Gateway
 * Request: { comboId: number, name: string, details: ComboDetailRequest[] }
 * Response: ResponseEntity<ApiResponse<ComboDto>>
 */
export async function updateComboApi(
  request: ComboUpdateRequest
): Promise<ApiResponse<ComboDto>> {
  const payload = {
    comboId: request.comboId,
    name: request.name.trim(),
    details: request.details || [],
  };

  let response = await fetchWithAuth('/menu/api/combo', {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });

  // Fallback to /menu/api/combo/{id} if endpoint expects path variable
  if (!response.ok && (response.status === 404 || response.status === 405)) {
    response = await fetchWithAuth(`/menu/api/combo/${request.comboId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
  }

  const contentType = response.headers.get('content-type');
  let data: any = null;
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const errorMessage =
      data?.message || `Lỗi máy chủ (${response.status}) khi cập nhật combo ID #${request.comboId}.`;
    throw new Error(errorMessage);
  }

  return data as ApiResponse<ComboDto>;
}

/**
 * DELETE /menu/api/combo/{comboId} (or /api/combo/{comboId})
 * Maps to deleteCombo(@PathVariable Long comboId) in ComboController behind API Gateway
 * Response: ResponseEntity<ApiResponse<Void>>
 */
export async function deleteComboApi(comboId: number): Promise<ApiResponse<void>> {
  const response = await fetchWithAuth(`/menu/api/combo/${comboId}`, {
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
      data?.message || `Lỗi máy chủ (${response.status}) khi xóa combo ID #${comboId}.`;
    throw new Error(errorMessage);
  }

  return data as ApiResponse<void>;
}
