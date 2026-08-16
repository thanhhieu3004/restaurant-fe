import type { TableEntity, TableCreateRequest, TableStatus } from '../types/restaurant';
import { fetchWithAuth } from './apiClient';

export interface ApiResponse<T> {
  message: string;
  body: T;
}

/**
 * TableDto matching table-api.md return type
 */
export interface TableDto {
  id: number;
  restaurantId: number;
  restaurantAddress?: string;
  floorId: number;
  tableNumber: string;
  qrCode: string;
  status: TableStatus | string;
  createdAt?: string;
  updatedAt?: string;
  maxPerson: number;
  restaurantName?: string;
  floorIndex?: number;
}

const TOKEN_STORAGE_KEY = 'restaurant_os_auth_token';

function getAuthHeaders(includeContentType = true): HeadersInit {
  const headers: HeadersInit = {
    Accept: 'application/json',
  };

  if (includeContentType) {
    headers['Content-Type'] = 'application/json';
  }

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
 * GET /restaurant/api/table
 * Maps to getAll() in TableController behind API Gateway
 */
export async function getAllTablesApi(): Promise<ApiResponse<TableEntity[]>> {
  const response = await fetchWithAuth('/restaurant/api/table', {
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
      data?.message || `Lỗi máy chủ (${response.status}) khi lấy danh sách bàn.`;
    throw new Error(errorMessage);
  }

  return data as ApiResponse<TableEntity[]>;
}

/**
 * GET /restaurant/api/table/{id}
 * Maps to getById(@PathVariable Long id) in TableController behind API Gateway
 */
export async function getTableByIdApi(id: number): Promise<ApiResponse<TableEntity>> {
  const response = await fetchWithAuth(`/restaurant/api/table/${id}`, {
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
      data?.message || `Không thể lấy thông tin bàn ID #${id} (${response.status}).`;
    throw new Error(errorMessage);
  }

  return data as ApiResponse<TableEntity>;
}

/**
 * POST /restaurant/api/table
 * Maps to create(@RequestBody CreateRequest createRequest) in TableController behind API Gateway
 * Request body: { floorId, tableNumber, capacity, qrCode }
 */
export async function createTableApi(
  request: TableCreateRequest
): Promise<ApiResponse<TableEntity>> {
  const payload = {
    floorId: Number(request.floorId),
    tableNumber: request.tableNumber.trim(),
    capacity: Number(request.capacity),
    qrCode: request.qrCode ? request.qrCode.trim() : `table-${request.floorId}-${request.tableNumber.trim()}`,
  };

  const response = await fetchWithAuth('/restaurant/api/table', {
    method: 'POST',
    headers: getAuthHeaders(true),
    body: JSON.stringify(payload),
  });

  const contentType = response.headers.get('content-type');
  let data: any = null;
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const errorMessage =
      data?.message || `Lỗi máy chủ (${response.status}) khi tạo bàn mới.`;
    throw new Error(errorMessage);
  }

  return data as ApiResponse<TableEntity>;
}

/**
 * GET /restaurant/api/table/qr/{tableId}
 * Maps to generateTableQr(@PathVariable Long tableId) in TableController behind API Gateway
 * Returns MediaType.IMAGE_PNG as Blob
 */
export async function getTableQrImageBlobApi(tableId: number): Promise<Blob> {
  const response = await fetchWithAuth(`/restaurant/api/table/qr/${tableId}`, {
    method: 'GET',
    headers: getAuthHeaders(false),
  });

  if (!response.ok) {
    let errorMsg = `Lỗi (${response.status}) khi tải ảnh mã QR của bàn #${tableId}`;
    try {
      const errJson = await response.json();
      if (errJson?.message) errorMsg = errJson.message;
    } catch {
      // Ignored if response is not JSON
    }
    throw new Error(errorMsg);
  }

  return await response.blob();
}

/**
 * GET /restaurant/api/table/qrCode/{qrCode}
 * Maps to findByQrCode(@PathVariable String qrCode) in TableController behind API Gateway
 */
export async function fetchTableByQrCode(qrCode: string): Promise<TableDto> {
  const url = `/restaurant/api/table/qrCode/${encodeURIComponent(qrCode)}`;

  const response = await fetchWithAuth(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Mã QR '${qrCode}' không tồn tại hoặc lỗi máy chủ (${response.status})`);
  }

  const result: ApiResponse<TableDto> = await response.json();
  if (!result.body) {
    throw new Error(`Không tìm thấy thông tin bàn cho mã QR '${qrCode}'`);
  }

  return result.body;
}


