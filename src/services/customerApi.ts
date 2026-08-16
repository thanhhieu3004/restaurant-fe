import type {
  CustomerEntity,
  CustomerCreateRequest,
  CustomerUpdateRequest,
  ApiResponse,
} from '../types/customer';
import { fetchWithAuth } from './apiClient';

const TOKEN_STORAGE_KEY = 'restaurant_os_auth_token';

/**
 * Builds standard authentication headers with Bearer token
 */
function getAuthHeaders(includeContentType = true): HeadersInit {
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

  return headers;
}

/**
 * Helper to process backend ApiResponse<T> and throw accurate error if response is not ok
 */
async function handleApiResponse<T>(
  response: Response,
  defaultErrorMessage: string
): Promise<ApiResponse<T>> {
  const contentType = response.headers.get('content-type');
  let data: any = null;
  if (contentType && contentType.includes('application/json')) {
    data = await response.json().catch(() => null);
  } else {
    const text = await response.text().catch(() => '');
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text || defaultErrorMessage, body: null };
    }
  }

  if (!response.ok) {
    const errorMessage =
      data?.message || `${defaultErrorMessage} (HTTP ${response.status})`;
    throw new Error(errorMessage);
  }

  return data as ApiResponse<T>;
}

/**
 * 1. Lấy danh sách tất cả khách hàng
 * GET /customer/api/customer
 * Spring Boot: CustomerController.findAll() -> ResponseEntity<ApiResponse<List<CustomerEntity>>>
 */
export async function getAllCustomersApi(): Promise<ApiResponse<CustomerEntity[]>> {
  const response = await fetchWithAuth('/customer/api/customer', {
    method: 'GET',
    headers: getAuthHeaders(false),
  });

  return handleApiResponse<CustomerEntity[]>(
    response,
    'Lỗi khi tải danh sách khách hàng'
  );
}

/**
 * 2. Lấy thông tin chi tiết khách hàng theo ID
 * GET /customer/api/customer/{id}
 * Spring Boot: CustomerController.findById(@PathVariable Long id) -> ResponseEntity<ApiResponse<CustomerEntity>>
 */
export async function getCustomerByIdApi(
  id: number
): Promise<ApiResponse<CustomerEntity>> {
  const response = await fetchWithAuth(`/customer/api/customer/${id}`, {
    method: 'GET',
    headers: getAuthHeaders(false),
  });

  return handleApiResponse<CustomerEntity>(
    response,
    `Lỗi khi lấy thông tin khách hàng #${id}`
  );
}

/**
 * 3. Tạo mới khách hàng
 * POST /customer/api/customer
 * Spring Boot: CustomerController.create(@RequestBody CustomerCreateRequest request) -> ResponseEntity<ApiResponse<CustomerEntity>>
 * Body: { fullName, phone }
 */
export async function createCustomerApi(
  request: CustomerCreateRequest
): Promise<ApiResponse<CustomerEntity>> {
  const payload: CustomerCreateRequest = {
    fullName: request.fullName.trim(),
    phone: request.phone.trim(),
  };

  const response = await fetchWithAuth('/customer/api/customer', {
    method: 'POST',
    headers: getAuthHeaders(true),
    body: JSON.stringify(payload),
  });

  return handleApiResponse<CustomerEntity>(
    response,
    'Lỗi khi tạo mới khách hàng'
  );
}

/**
 * 4. Cập nhật thông tin khách hàng
 * PUT /customer/api/customer/{id}
 * Spring Boot: CustomerController.update(@PathVariable Long id, @RequestBody CustomerUpdateRequest request) -> ResponseEntity<ApiResponse<CustomerEntity>>
 * Body: { fullName }
 */
export async function updateCustomerApi(
  id: number,
  request: CustomerUpdateRequest
): Promise<ApiResponse<CustomerEntity>> {
  const payload: CustomerUpdateRequest = {
    fullName: request.fullName.trim(),
  };

  const response = await fetchWithAuth(`/customer/api/customer/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(true),
    body: JSON.stringify(payload),
  });

  return handleApiResponse<CustomerEntity>(
    response,
    `Lỗi khi cập nhật khách hàng #${id}`
  );
}

/**
 * 5. Xóa khách hàng
 * DELETE /customer/api/customer/{id}
 * Spring Boot: CustomerController.delete(@PathVariable Long id) -> ResponseEntity<ApiResponse<CustomerEntity>>
 */
export async function deleteCustomerApi(
  id: number
): Promise<ApiResponse<CustomerEntity>> {
  const response = await fetchWithAuth(`/customer/api/customer/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(false),
  });

  return handleApiResponse<CustomerEntity>(
    response,
    `Lỗi khi xóa khách hàng #${id}`
  );
}

/**
 * 6. Khóa khách hàng (Block)
 * POST /customer/api/customer/block hoặc /customer/api/customer/block/{id}
 * Spring Boot: CustomerController.block(@PathVariable Long id) -> ResponseEntity<ApiResponse<CustomerEntity>>
 */
export async function blockCustomerApi(
  id: number
): Promise<ApiResponse<CustomerEntity>> {
  // Thử gửi dạng path /block/${id} hoặc /block?id=${id}
  let response = await fetchWithAuth(`/customer/api/customer/block/${id}`, {
    method: 'POST',
    headers: getAuthHeaders(false),
  });

  if (response.status === 404 || response.status === 405) {
    response = await fetchWithAuth(`/customer/api/customer/block?id=${id}`, {
      method: 'POST',
      headers: getAuthHeaders(false),
    });
  }

  return handleApiResponse<CustomerEntity>(
    response,
    `Lỗi khi khóa khách hàng #${id}`
  );
}

/**
 * 7. Mở khóa khách hàng (Unblock)
 * POST /customer/api/customer/unblock hoặc /customer/api/customer/unblock/{id}
 * Spring Boot: CustomerController.unblock(@PathVariable Long id) -> ResponseEntity<ApiResponse<CustomerEntity>>
 */
export async function unblockCustomerApi(
  id: number
): Promise<ApiResponse<CustomerEntity>> {
  let response = await fetchWithAuth(`/customer/api/customer/unblock/${id}`, {
    method: 'POST',
    headers: getAuthHeaders(false),
  });

  if (response.status === 404 || response.status === 405) {
    response = await fetchWithAuth(`/customer/api/customer/unblock?id=${id}`, {
      method: 'POST',
      headers: getAuthHeaders(false),
    });
  }

  return handleApiResponse<CustomerEntity>(
    response,
    `Lỗi khi mở khóa khách hàng #${id}`
  );
}
