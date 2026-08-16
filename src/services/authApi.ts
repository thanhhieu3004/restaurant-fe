import type { AuthUser, JwtPayload } from '../types/auth';
import type { KeycloakRole } from '../types/staff';

export interface KeycloakTokenBody {
  access_token: string;
  expires_in: number;
  refresh_expires_in: number;
  refresh_token: string;
  token_type: string;
  'not-before-policy'?: number;
  session_state?: string;
  scope?: string;
}

export interface ApiResponse<T> {
  body: T | null;
  message: string;
}

export type LoginApiResponse = ApiResponse<KeycloakTokenBody>;

/**
 * Parses JWT token base64 payload safely and decodes Unicode/UTF-8
 */
export function parseJwtPayload(token: string): JwtPayload | null {
  if (!token || typeof token !== 'string') return null;
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (err) {
    console.error('Không thể giải mã JWT Token:', err);
    return null;
  }
}

/**
 * Calculates refresh token expiration timestamp (in milliseconds)
 * 1. Checks refresh_expires_in (seconds) from login/refresh response
 * 2. Parses exp claim from refreshToken JWT payload
 * 3. Fallback to default timeout
 */
export function calculateRefreshTokenExpiresAt(
  refreshToken?: string | null,
  refreshExpiresInSeconds?: number | null
): number | null {
  if (typeof refreshExpiresInSeconds === 'number' && refreshExpiresInSeconds > 0) {
    return Date.now() + refreshExpiresInSeconds * 1000;
  }
  if (refreshToken) {
    const payload = parseJwtPayload(refreshToken);
    if (payload?.exp && typeof payload.exp === 'number') {
      return payload.exp * 1000;
    }
  }
  return null;
}

/**
 * Normalizes and extracts Keycloak roles from token claims
 */
export function extractRolesFromPayload(payload: JwtPayload): {
  primaryRole: KeycloakRole;
  matchedRoles: KeycloakRole[];
  allRealmRoles: string[];
  resourceRoles: Record<string, string[]>;
} {
  const allRealmRoles: string[] = Array.isArray(payload.realm_access?.roles)
    ? payload.realm_access.roles
    : [];

  const resourceRoles: Record<string, string[]> = {};
  if (payload.resource_access && typeof payload.resource_access === 'object') {
    Object.entries(payload.resource_access).forEach(([clientKey, clientObj]) => {
      if (Array.isArray(clientObj?.roles)) {
        resourceRoles[clientKey] = clientObj.roles;
      }
    });
  }

  // Combine realm roles + any client resource roles
  const combinedRoles = new Set<string>([
    ...allRealmRoles.map((r) => r.toUpperCase()),
    ...Object.values(resourceRoles).flatMap((roles) => roles.map((r) => r.toUpperCase())),
  ]);

  const matchedRoles: KeycloakRole[] = [];

  if (combinedRoles.has('ADMIN') || combinedRoles.has('ROLE_ADMIN')) {
    matchedRoles.push('ADMIN');
  }
  if (combinedRoles.has('KITCHEN') || combinedRoles.has('ROLE_KITCHEN')) {
    matchedRoles.push('KITCHEN');
  }
  if (combinedRoles.has('WAITER') || combinedRoles.has('ROLE_WAITER')) {
    matchedRoles.push('WAITER');
  }

  // Default to ADMIN if no recognized role or fallback
  let primaryRole: KeycloakRole = 'ADMIN';
  if (matchedRoles.includes('ADMIN')) {
    primaryRole = 'ADMIN';
  } else if (matchedRoles.includes('KITCHEN')) {
    primaryRole = 'KITCHEN';
  } else if (matchedRoles.includes('WAITER')) {
    primaryRole = 'WAITER';
  } else if (matchedRoles.length > 0) {
    primaryRole = matchedRoles[0];
  }

  return {
    primaryRole,
    matchedRoles: matchedRoles.length > 0 ? matchedRoles : [primaryRole],
    allRealmRoles,
    resourceRoles,
  };
}

/**
 * Extracts AuthUser object from real Keycloak JWT access token payload
 */
export function extractUserFromToken(accessToken: string, defaultUsername = ''): AuthUser {
  const payload = parseJwtPayload(accessToken);
  if (!payload) {
    throw new Error('Mã access_token không hợp lệ hoặc sai định dạng JWT');
  }

  const username: string =
    payload.preferred_username ||
    payload.username ||
    payload.sub ||
    defaultUsername ||
    'admin';

  let fullName: string = typeof payload.name === 'string' && payload.name.trim() ? payload.name.trim() : '';
  if (!fullName && (payload.given_name || payload.family_name)) {
    fullName = `${payload.family_name || ''} ${payload.given_name || ''}`.trim();
  }
  if (!fullName) {
    fullName = username;
  }

  const email: string = payload.email || `${username}@restaurant.com`;
  const { primaryRole, matchedRoles, allRealmRoles, resourceRoles } = extractRolesFromPayload(payload);

  let title = 'Quản trị viên Hệ thống';
  if (primaryRole === 'WAITER') title = 'Nhân viên Phục vụ Bàn';
  if (primaryRole === 'KITCHEN') title = 'Bếp Trưởng / Nhân viên Bếp (KDS)';

  return {
    id: payload.sub || `usr-${Date.now()}`,
    username,
    fullName,
    role: primaryRole,
    roles: matchedRoles,
    allRealmRoles,
    resourceRoles,
    email,
    shift: 'Ca Sáng (08:00 - 16:00)',
    restaurantName: 'Hệ thống Nhà hàng RestaurantOS',
    title,
    tokenPayload: payload,
    tokenExpiresAt: payload.exp ? payload.exp * 1000 : undefined,
    tokenIssuedAt: payload.iat ? payload.iat * 1000 : undefined,
  };
}

/**
 * Generates Authorization header with Bearer token
 */
export function getAuthHeader(token?: string | null): Record<string, string> {
  const storedToken = token || localStorage.getItem('restaurant_os_auth_token');
  if (storedToken) {
    return { Authorization: `Bearer ${storedToken}` };
  }
  return {};
}

/**
 * Calls real backend API Gateway login endpoint according to auth-api.md:
 * Path: /identity/api/auth/login
 * Method: POST
 * Params: @RequestParam String username, @RequestParam String password (truyền qua Query URL, không cần body)
 */
export async function loginApi(username: string, password: string): Promise<LoginApiResponse> {
  const params = new URLSearchParams({
    username: username.trim(),
    password: password.trim(),
  });

  // Gọi endpoint proxy /api/auth/login với query params (không cần body)
  const url = `/api/auth/login?${params.toString()}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
    },
  });

  const text = await response.text();
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    data = { message: text, body: null };
  }

  if (!response.ok) {
    const errorMsg =
      data?.message ||
      data?.error_description ||
      data?.error ||
      `Đăng nhập thất bại (Mã lỗi HTTP: ${response.status})`;
    throw new Error(errorMsg);
  }

  if (!data?.body?.access_token && !data?.access_token) {
    throw new Error(data?.message || 'Phản hồi từ máy chủ không chứa access_token');
  }

  // Chuẩn hóa nếu server trả trực tiếp token hay bọc trong ApiResponse { message, body }
  if (!data.body && data.access_token) {
    data = {
      message: data.message || 'Đăng nhập thành công',
      body: data,
    };
  }

  return data as LoginApiResponse;
}


