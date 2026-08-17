import type { TableEntity, TableStatus } from '../types/restaurant';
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
 * GET /restaurant/api/table/all
 * Maps to findAll() in TableController behind API Gateway (table-api.md)
 */
export async function getAllTablesApi(): Promise<ApiResponse<TableEntity[]>> {
  const response = await fetchWithAuth('/restaurant/api/table/all', {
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
      data?.message || `Lỗi máy chủ (${response.status}) khi lấy danh sách tất cả bàn.`;
    throw new Error(errorMessage);
  }

  return data as ApiResponse<TableEntity[]>;
}



