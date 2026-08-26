import { getAuthHeader } from './authApi';
import { fetchWithAuth } from './apiClient';

export interface RegisterDto {
  username: string;
  email: string;
  password?: string;
  role: string;
  lastName?: string;
  firstName?: string;
}

export interface UpdateUserDto {
  email?: string;
  firstName?: string;
  lastName?: string;
  enabled?: boolean;
}

export interface UserRepresentation {
  id: string;
  username: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  enabled?: boolean;
  emailVerified?: boolean;
  createdTimestamp?: number;
  [key: string]: any;
}

export interface RoleRepresentation {
  id?: string;
  name?: string;
  description?: string;
  composite?: boolean;
  clientRole?: boolean;
  containerId?: string;
}

export interface ApiResponse<T> {
  message: string;
  body: T;
}

/**
 * 4. LOGOUT - Đăng xuất và hủy refresh token tại Keycloak theo identity-api.md
 * POST /identity/api/identity/logout?refreshToken={refreshToken}
 */
export async function logoutApi(refreshToken?: string | null): Promise<ApiResponse<string> | any> {
  const token = (refreshToken || localStorage.getItem('restaurant_os_refresh_token') || '').trim();
  if (!token) {
    return { message: 'Logged out successfully', body: null };
  }

  try {
    const params = new URLSearchParams({ refreshToken: token });
    const response = await fetch(`/identity/api/identity/logout?${params.toString()}`, {
      method: 'POST',
      headers: {
        Accept: 'application/json, text/plain, */*',
        ...getAuthHeader(),
      },
    });

    const contentType = response.headers.get('content-type') || '';
    let data;
    if (contentType.includes('application/json')) {
      data = await response.json().catch(() => ({ message: 'Logged out successfully', body: null }));
    } else {
      const text = await response.text().catch(() => 'Logged out successfully');
      data = { message: text || 'Logged out successfully', body: null };
    }

    return data;
  } catch (err: any) {
    console.warn('[logoutApi] Không thể kết nối tới backend logout API:', err?.message);
    return { message: 'Logged out successfully', body: null };
  }
}

/**
 * REFRESH TOKEN - Làm mới access_token dựa theo refreshToken
 * POST /identity/api/identity/refresh?refreshToken={refreshToken}
 */
export async function refreshTokenApi(refreshToken: string): Promise<any> {
  const params = new URLSearchParams({ refreshToken: refreshToken.trim() });
  const response = await fetch(`/identity/api/identity/refresh?${params.toString()}`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
    },
  });

  const data = await response.json().catch(() => ({ message: 'Không thể làm mới token', body: null }));
  if (!response.ok) {
    throw new Error(data?.message || `Làm mới token thất bại (Mã HTTP: ${response.status})`);
  }

  return data;
}

/**
 * 1. REGISTER - Đăng ký user mới và gán role theo identity-api.md
 * POST /identity/api/identity/register
 */
export async function registerUserApi(dto: RegisterDto): Promise<ApiResponse<string>> {
  const response = await fetchWithAuth('/identity/api/identity/register', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...getAuthHeader(),
    },
    body: JSON.stringify(dto),
  });

  const data = await response.json().catch(() => ({ message: 'Không thể xử lý phản hồi từ server', body: null }));
  if (!response.ok) {
    throw new Error(data?.message || `Đăng ký user thất bại (Mã HTTP: ${response.status})`);
  }
  return data;
}

/**
 * 6. GET ALL USERS - Lấy tất cả user
 * GET /identity/api/identity/users
 */
export async function getAllUsersApi(): Promise<ApiResponse<UserRepresentation[]>> {
  const response = await fetchWithAuth('/identity/api/identity/users', {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      ...getAuthHeader(),
    },
  });

  const data = await response.json().catch(() => ({ message: 'Không thể tải danh sách user', body: [] }));
  if (!response.ok) {
    throw new Error(data?.message || `Lấy danh sách user thất bại (Mã HTTP: ${response.status})`);
  }
  return data;
}

/**
 * 5. GET USER BY ID - Lấy một user theo ID
 * GET /identity/api/identity/users/{userId}
 */
export async function getUserByIdApi(userId: string): Promise<ApiResponse<UserRepresentation>> {
  const response = await fetchWithAuth(`/identity/api/identity/users/${encodeURIComponent(userId)}`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      ...getAuthHeader(),
    },
  });

  const data = await response.json().catch(() => ({ message: 'Không thể lấy thông tin user', body: null }));
  if (!response.ok) {
    throw new Error(data?.message || `Lấy thông tin user thất bại (Mã HTTP: ${response.status})`);
  }
  return data;
}

/**
 * 5b. GET USER BY USERNAME - Lấy user theo username
 * GET /identity/api/identity/users/search?username={username}
 */
export async function getUserByUsernameApi(username: string): Promise<ApiResponse<UserRepresentation>> {
  const response = await fetchWithAuth(`/identity/api/identity/users/search?username=${encodeURIComponent(username)}`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      ...getAuthHeader(),
    },
  });

  const data = await response.json().catch(() => ({ message: 'Không tìm thấy user', body: null }));
  if (!response.ok) {
    throw new Error(data?.message || `Tìm kiếm user thất bại (Mã HTTP: ${response.status})`);
  }
  return data;
}

/**
 * 7. UPDATE USER - Cập nhật thông tin user (email, firstName, lastName, enabled)
 * PUT /identity/api/identity/users/{userId}
 */
export async function updateUserApi(userId: string, dto: UpdateUserDto): Promise<ApiResponse<string>> {
  const response = await fetchWithAuth(`/identity/api/identity/users/${encodeURIComponent(userId)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...getAuthHeader(),
    },
    body: JSON.stringify(dto),
  });

  const data = await response.json().catch(() => ({ message: 'Không thể cập nhật user', body: null }));
  if (!response.ok) {
    throw new Error(data?.message || `Cập nhật user thất bại (Mã HTTP: ${response.status})`);
  }
  return data;
}

/**
 * 8. UPDATE PASSWORD - Cập nhật mật khẩu user (reset password)
 * PUT /identity/api/identity/users/{userId}/password?newPassword={newPassword}
 */
export async function updatePasswordApi(userId: string, newPassword: string): Promise<ApiResponse<string>> {
  const params = new URLSearchParams({ newPassword });
  const response = await fetchWithAuth(`/identity/api/identity/users/${encodeURIComponent(userId)}/password?${params.toString()}`, {
    method: 'PUT',
    headers: {
      Accept: 'application/json',
      ...getAuthHeader(),
    },
  });

  const data = await response.json().catch(() => ({ message: 'Không thể cập nhật mật khẩu', body: null }));
  if (!response.ok) {
    throw new Error(data?.message || `Cập nhật mật khẩu thất bại (Mã HTTP: ${response.status})`);
  }
  return data;
}

/**
 * 9. UPDATE ROLES - Thay thế toàn bộ roles của user
 * PUT /identity/api/identity/users/{userId}/roles
 */
export async function updateUserRolesApi(userId: string, roles: string[]): Promise<ApiResponse<string>> {
  const response = await fetchWithAuth(`/identity/api/identity/users/${encodeURIComponent(userId)}/roles`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...getAuthHeader(),
    },
    body: JSON.stringify(roles),
  });

  const data = await response.json().catch(() => ({ message: 'Không thể cập nhật roles', body: null }));
  if (!response.ok) {
    throw new Error(data?.message || `Cập nhật roles thất bại (Mã HTTP: ${response.status})`);
  }
  return data;
}

/**
 * 9b. ADD ROLES - Thêm role mới cho user (không xóa role cũ)
 * POST /identity/api/identity/users/{userId}/roles
 */
export async function addRolesToUserApi(userId: string, roles: string[]): Promise<ApiResponse<string>> {
  const response = await fetchWithAuth(`/identity/api/identity/users/${encodeURIComponent(userId)}/roles`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...getAuthHeader(),
    },
    body: JSON.stringify(roles),
  });

  const data = await response.json().catch(() => ({ message: 'Không thể thêm roles', body: null }));
  if (!response.ok) {
    throw new Error(data?.message || `Thêm roles thất bại (Mã HTTP: ${response.status})`);
  }
  return data;
}

/**
 * 9c. GET USER ROLES - Lấy danh sách role của user
 * GET /identity/api/identity/users/{userId}/roles
 */
export async function getUserRolesApi(userId: string): Promise<ApiResponse<RoleRepresentation[]>> {
  const response = await fetchWithAuth(`/identity/api/identity/users/${encodeURIComponent(userId)}/roles`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      ...getAuthHeader(),
    },
  });

  const data = await response.json().catch(() => ({ message: 'Không thể lấy danh sách roles', body: [] }));
  if (!response.ok) {
    throw new Error(data?.message || `Lấy danh sách roles thất bại (Mã HTTP: ${response.status})`);
  }
  return data;
}

/**
 * 10. DELETE USER - Xóa user
 * DELETE /identity/api/identity/users/{userId}
 */
export async function deleteUserApi(userId: string): Promise<ApiResponse<string>> {
  const response = await fetchWithAuth(`/identity/api/identity/users/${encodeURIComponent(userId)}`, {
    method: 'DELETE',
    headers: {
      Accept: 'application/json',
      ...getAuthHeader(),
    },
  });

  const data = await response.json().catch(() => ({ message: 'Không thể xóa user', body: null }));
  if (!response.ok) {
    throw new Error(data?.message || `Xóa user thất bại (Mã HTTP: ${response.status})`);
  }
  return data;
}
