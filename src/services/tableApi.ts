import type {
  TableEntity,
  TableDto,
  TableCreateRequest,
  TableUpdateRequest,
  TableReserveRequest,
} from '../types/restaurant';
import { fetchWithAuth } from './apiClient';

export interface ApiResponse<T> {
  message: string;
  body: T;
}

export type { TableDto, TableCreateRequest, TableUpdateRequest, TableReserveRequest };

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
 * 1. GET /restaurant/api/table/all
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

/**
 * 2. GET /restaurant/api/table?restaurantId={restaurantId}&floorId={floorId}
 * Maps to findByRestaurantIdAndFloorId(restaurantId, floorId) in TableController (table-api.md)
 */
export async function getTablesByRestaurantAndFloorApi(
  restaurantId: number,
  floorId: number
): Promise<ApiResponse<TableEntity[]>> {
  const url = `/restaurant/api/table?restaurantId=${encodeURIComponent(
    restaurantId
  )}&floorId=${encodeURIComponent(floorId)}`;

  const response = await fetchWithAuth(url, {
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
      data?.message || `Lỗi máy chủ (${response.status}) khi lấy danh sách bàn theo nhà hàng và lầu.`;
    throw new Error(errorMessage);
  }

  return data as ApiResponse<TableEntity[]>;
}

/**
 * 3. GET /restaurant/api/table/{id}
 * Maps to getById(id) in TableController (table-api.md)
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
      data?.message || `Lỗi máy chủ (${response.status}) khi lấy thông tin bàn #${id}.`;
    throw new Error(errorMessage);
  }

  return data as ApiResponse<TableEntity>;
}

/**
 * 4. POST /restaurant/api/table
 * Maps to create(CreateRequest) in TableController (table-api.md)
 * Payload schema: { floorId: Long, restaurantId: Long, index: int, qrCode: String, maxPerson: int }
 */
export async function createTableApi(
  reqData: TableCreateRequest
): Promise<ApiResponse<TableEntity>> {
  const indexVal = reqData.index !== undefined
    ? reqData.index
    : (reqData.tableNumber ? parseInt(reqData.tableNumber.replace(/\D/g, ''), 10) || 1 : 1);

  const maxPersonVal = reqData.maxPerson ?? reqData.capacity ?? 4;

  const response = await fetchWithAuth('/restaurant/api/table', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({
      floorId: reqData.floorId,
      restaurantId: reqData.restaurantId,
      index: indexVal,
      qrCode: reqData.qrCode || '',
      maxPerson: maxPersonVal,
    }),
  });

  const contentType = response.headers.get('content-type');
  let data: any = null;
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const errorMessage =
      data?.message || `Lỗi máy chủ (${response.status}) khi tạo bàn ăn mới.`;
    throw new Error(errorMessage);
  }

  return data as ApiResponse<TableEntity>;
}

/**
 * 5. POST /restaurant/api/table/reserve
 * Maps to reserveTable(ReserveRequest) in TableController (table-api.md)
 */
export async function reserveTableApi(
  reqData: TableReserveRequest
): Promise<ApiResponse<any>> {
  const response = await fetchWithAuth('/restaurant/api/table/reserve', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({
      customerPhone: reqData.customerPhone,
      customerName: reqData.customerName,
      restaurantId: reqData.restaurantId,
      floorId: reqData.floorId,
      tableId: reqData.tableId,
      numberOfGuests: reqData.numberOfGuests,
    }),
  });

  const contentType = response.headers.get('content-type');
  let data: any = null;
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const errorMessage =
      data?.message || `Lỗi máy chủ (${response.status}) khi đặt bàn trước.`;
    throw new Error(errorMessage);
  }

  return data as ApiResponse<any>;
}

/**
 * 6. GET /restaurant/api/table/qrCode/{qrCode}
 * Maps to findByQrCode(qrCode) in TableController (table-api.md)
 */
export async function findTableByQrCodeApi(qrCode: string): Promise<ApiResponse<TableDto>> {
  const response = await fetchWithAuth(
    `/restaurant/api/table/qrCode/${encodeURIComponent(qrCode)}`,
    {
      method: 'GET',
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
      data?.message || `Lỗi máy chủ (${response.status}) khi tìm thông tin bàn theo mã QR.`;
    throw new Error(errorMessage);
  }

  return data as ApiResponse<TableDto>;
}

/**
 * 7. POST /restaurant/api/table/empty?restaurantId={restaurantId}&floorId={floorId}&tableId={tableId}
 * Maps to empty(...) in TableController (table-api.md)
 */
export async function emptyTableApi(
  restaurantId: number,
  floorId: number,
  tableId: number
): Promise<ApiResponse<any>> {
  const url = `/restaurant/api/table/empty?restaurantId=${encodeURIComponent(
    restaurantId
  )}&floorId=${encodeURIComponent(floorId)}&tableId=${encodeURIComponent(tableId)}`;

  const response = await fetchWithAuth(url, {
    method: 'POST',
    headers: getAuthHeaders(),
  });

  const contentType = response.headers.get('content-type');
  let data: any = null;
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const errorMessage =
      data?.message || `Lỗi máy chủ (${response.status}) khi chuyển trạng thái bàn về EMPTY.`;
    throw new Error(errorMessage);
  }

  return data as ApiResponse<any>;
}

/**
 * 8. POST /restaurant/api/table/block?tableId={tableId}
 * Maps to block(tableId) in TableController behind API Gateway (table-api.md)
 */
export async function blockTableApi(
  arg1: number,
  arg2?: number,
  arg3?: number
): Promise<ApiResponse<any>> {
  let tableId: number;
  let restaurantId: number | undefined;
  let floorId: number | undefined;

  // Handle both signatures: blockTableApi(tableId) OR blockTableApi(restaurantId, floorId, tableId)
  if (arg2 !== undefined && arg3 !== undefined) {
    restaurantId = arg1;
    floorId = arg2;
    tableId = arg3;
  } else {
    tableId = arg1;
  }

  let url = `/restaurant/api/table/block?tableId=${encodeURIComponent(tableId)}`;
  if (restaurantId && floorId) {
    url += `&restaurantId=${encodeURIComponent(restaurantId)}&floorId=${encodeURIComponent(floorId)}`;
  }

  const response = await fetchWithAuth(url, {
    method: 'POST',
    headers: getAuthHeaders(),
  });

  const contentType = response.headers.get('content-type');
  let data: any = null;
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const errorMessage =
      data?.message || `Lỗi máy chủ (${response.status}) khi khóa bàn (BLOCK).`;
    throw new Error(errorMessage);
  }

  return data as ApiResponse<any>;
}

/**
 * 9. PUT /restaurant/api/table
 * Maps to update(TableUpdateRequest) in TableController (table-api.md)
 */
export async function updateTableApi(
  reqData: TableUpdateRequest
): Promise<ApiResponse<any>> {
  const response = await fetchWithAuth('/restaurant/api/table', {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({
      tableId: reqData.tableId,
      maxPerson: reqData.maxPerson,
      qrCode: reqData.qrCode || '',
    }),
  });

  const contentType = response.headers.get('content-type');
  let data: any = null;
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const errorMessage =
      data?.message || `Lỗi máy chủ (${response.status}) khi cập nhật thông tin bàn.`;
    throw new Error(errorMessage);
  }

  return data as ApiResponse<any>;
}




