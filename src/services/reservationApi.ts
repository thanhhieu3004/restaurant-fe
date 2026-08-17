import type {
  ApiResponse,
  ReserveTableRequest,
  ReserveEntity,
} from '../types/reservation';
import { fetchWithAuth } from './apiClient';

const TOKEN_STORAGE_KEY = 'restaurant_os_auth_token';
const AUTH_STORAGE_KEY = 'restaurant_os_auth_user';

/**
 * Retrieves the current user's ID or username for X-User-Id header
 */
export function getCurrentUserId(): string {
  try {
    const storedUser = localStorage.getItem(AUTH_STORAGE_KEY);
    if (storedUser) {
      const u = JSON.parse(storedUser);
      if (u.id || u.username) {
        return String(u.id || u.username);
      }
      if (u.tokenPayload?.sub) {
        return String(u.tokenPayload.sub);
      }
    }
  } catch (err) {
    console.warn('Could not read user info from localStorage', err);
  }
  return 'ADMIN';
}

/**
 * Builds standard authentication and user headers
 */
function getReservationHeaders(userId?: string, includeContentType = true): HeadersInit {
  const headers: Record<string, string> = {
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

  const effectiveUserId = userId || getCurrentUserId();
  if (effectiveUserId) {
    headers['X-User-Id'] = effectiveUserId;
  }

  return headers;
}

/**
 * Helper to process backend ApiResponse<T> and throw error if not ok
 */
async function handleApiResponse<T>(response: Response, defaultErrorMessage: string): Promise<ApiResponse<T>> {
  const contentType = response.headers.get('content-type');
  let data: any = null;
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  } else {
    const text = await response.text();
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text || defaultErrorMessage, body: null };
    }
  }

  if (!response.ok) {
    const errorMessage = data?.message || `${defaultErrorMessage} (HTTP ${response.status})`;
    throw new Error(errorMessage);
  }

  return data as ApiResponse<T>;
}

/**
 * 1. Đặt bàn
 * POST /reservation/api/reservation/reserve
 * Body: ReserveTableRequest
 * Header: X-User-Id
 * Response: ApiResponse<Boolean>
 */
export async function reserveTableApi(
  request: ReserveTableRequest,
  userId?: string
): Promise<ApiResponse<boolean>> {
  const payload: ReserveTableRequest = {
    restaurantId: Number(request.restaurantId),
    floorId: Number(request.floorId),
    tableId: Number(request.tableId),
    numberOfGuests: Number(request.numberOfGuests),
    checkin: request.checkin,
    customerPhone: request.customerPhone.trim(),
    customerName: request.customerName.trim(),
    ...(request.note !== undefined && { note: request.note.trim() }),
  };

  const response = await fetchWithAuth('/reservation/api/reservation/reserve', {
    method: 'POST',
    headers: getReservationHeaders(userId, true),
    body: JSON.stringify(payload),
  });

  return handleApiResponse<boolean>(response, 'Lỗi khi đặt bàn');
}

/**
 * 2. Lấy tất cả danh sách đặt bàn (Backend trả về List<ReserveEntity>)
 * GET /reservation/api/reservation
 * Response: ApiResponse<List<ReserveEntity>>
 */
export async function findAllReservationsApi(): Promise<ApiResponse<ReserveEntity[]>> {
  const response = await fetchWithAuth('/reservation/api/reservation', {
    method: 'GET',
    headers: getReservationHeaders(),
  });

  return handleApiResponse<ReserveEntity[]>(
    response,
    'Lỗi khi lấy danh sách đặt bàn'
  );
}

/**
 * 3. Lấy chi tiết thông tin đặt bàn
 * GET /reservation/api/reservation/{id}
 * Response: ApiResponse<ReserveEntity>
 */
export async function getReservationByIdApi(
  id: number
): Promise<ApiResponse<ReserveEntity>> {
  const response = await fetchWithAuth(`/reservation/api/reservation/${id}`, {
    method: 'GET',
    headers: getReservationHeaders(),
  });

  return handleApiResponse<ReserveEntity>(
    response,
    `Lỗi khi lấy thông tin đặt bàn #${id}`
  );
}

/**
 * 4. Check-in nhận bàn
 * POST /reservation/api/reservation/checkin/{id}
 * Header: X-User-Id
 * Response: ApiResponse<ReserveEntity>
 */
export async function checkinReservationApi(
  id: number,
  userId?: string
): Promise<ApiResponse<ReserveEntity>> {
  const response = await fetchWithAuth(`/reservation/api/reservation/checkin/${id}`, {
    method: 'POST',
    headers: getReservationHeaders(userId, false),
  });

  return handleApiResponse<ReserveEntity>(
    response,
    `Lỗi khi check-in bàn #${id}`
  );
}

/**
 * 5. Lấy danh sách lịch đặt bàn theo nhà hàng (Backend trả về List<ReserveEntity>)
 * GET /reservation/api/reservation/restaurant/{restaurantId}
 * Response: ApiResponse<List<ReserveEntity>>
 */
export async function findReservationsByRestaurantIdApi(
  restaurantId: number
): Promise<ApiResponse<ReserveEntity[]>> {
  const response = await fetchWithAuth(
    `/reservation/api/reservation/restaurant/${restaurantId}`,
    {
      method: 'GET',
      headers: getReservationHeaders(),
    }
  );

  return handleApiResponse<ReserveEntity[]>(
    response,
    `Lỗi khi lấy danh sách lịch đặt bàn theo nhà hàng #${restaurantId}`
  );
}

/**
 * 6. Hủy đặt bàn
 * POST /reservation/api/reservation/cancel/{id}
 * Header: X-User-Id
 * Response: ApiResponse<ReserveEntity>
 */
export async function cancelReservationApi(
  id: number,
  userId?: string
): Promise<ApiResponse<ReserveEntity>> {
  const response = await fetchWithAuth(`/reservation/api/reservation/cancel/${id}`, {
    method: 'POST',
    headers: getReservationHeaders(userId, false),
  });

  return handleApiResponse<ReserveEntity>(
    response,
    `Lỗi khi hủy đặt bàn #${id}`
  );
}

/**
 * 7. Lấy danh sách lịch đặt bàn theo số điện thoại khách hàng
 * GET /reservation/api/reservation/customer/{customerPhone}
 * Response: ApiResponse<List<ReserveEntity>>
 */
export async function findReservationsByCustomerPhoneApi(
  customerPhone: string
): Promise<ApiResponse<ReserveEntity[]>> {
  const cleanPhone = encodeURIComponent(customerPhone.trim());
  const response = await fetchWithAuth(`/reservation/api/reservation/customer/${cleanPhone}`, {
    method: 'GET',
    headers: getReservationHeaders(),
  });

  return handleApiResponse<ReserveEntity[]>(
    response,
    `Lỗi khi lấy danh sách lịch đặt bàn của khách hàng ${customerPhone}`
  );
}

/**
 * 8. Lấy danh sách lịch đặt bàn theo nhà hàng, lầu có trạng thái CONFIRMED
 * GET /reservation/api/reservation/reserve?restaurantId={restaurantId}&floorId={floorId}
 * Response: ApiResponse<List<ReserveEntity>>
 */
export async function findReservationForReserveApi(
  restaurantId: number,
  floorId: number
): Promise<ApiResponse<ReserveEntity[]>> {
  const params = new URLSearchParams({
    restaurantId: String(restaurantId),
    floorId: String(floorId),
  });

  const response = await fetchWithAuth(
    `/reservation/api/reservation/reserve?${params.toString()}`,
    {
      method: 'GET',
      headers: getReservationHeaders(),
    }
  );

  return handleApiResponse<ReserveEntity[]>(
    response,
    'Lỗi khi lấy danh sách lịch đặt bàn CONFIRMED theo nhà hàng và lầu'
  );
}

/**
 * 9. Xóa các lịch đặt bàn đã checkin
 * DELETE /reservation/api/reservation/reserve/checkin
 * Body: List<Long> (e.g. [1, 2, 3])
 * Response: ApiResponse<?>
 */
export async function deleteByStatusCheckinApi(
  ids: number[]
): Promise<ApiResponse<any>> {
  const response = await fetchWithAuth(
    '/reservation/api/reservation/reserve/checkin',
    {
      method: 'DELETE',
      headers: getReservationHeaders(undefined, true),
      body: JSON.stringify(ids),
    }
  );

  return handleApiResponse<any>(
    response,
    'Lỗi khi xóa các lịch đặt bàn đã checkin'
  );
}

