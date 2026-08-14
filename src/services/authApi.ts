import type { AuthUser } from '../types/auth';
import type { KeycloakRole } from '../types/staff';

export interface LoginResponseBody {
  access_token: string;
  expires_in: number;
  refresh_expires_in: number;
  refresh_token: string;
  token_type: string;
  'not-before-policy'?: number;
  session_state?: string;
  scope?: string;
}

export interface LoginResponse {
  access_token?: string;
  expires_in?: number;
  refresh_expires_in?: number;
  refresh_token?: string;
  token_type?: string;
  'not-before-policy'?: number;
  session_state?: string;
  scope?: string;
  message?: string;
  body?: LoginResponseBody;
  error?: string;
}

export interface JwtPayload {
  sub?: string;
  preferred_username?: string;
  email?: string;
  name?: string;
  realm_access?: {
    roles?: string[];
  };
  resource_access?: Record<string, { roles?: string[] }>;
  exp?: number;
  iat?: number;
  [key: string]: any;
}

/**
 * Parses JWT token base64 payload safely without external dependencies
 */
export function parseJwtPayload(token: string): JwtPayload | null {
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
    console.warn('Could not parse JWT token payload:', err);
    return null;
  }
}

/**
 * Extracts AuthUser object from Keycloak JWT access token
 */
export function extractUserFromToken(accessToken: string, defaultUsername = ''): AuthUser {
  const payload = parseJwtPayload(accessToken);
  const username = payload?.preferred_username || defaultUsername || 'user';
  const email = payload?.email || `${username}@restaurant.com`;

  // Extract roles array from Keycloak realm_access claim
  const realmRoles: string[] = payload?.realm_access?.roles || [];
  
  let role: KeycloakRole = 'ADMIN';
  if (realmRoles.includes('ADMIN') || realmRoles.includes('ROLE_ADMIN')) {
    role = 'ADMIN';
  } else if (realmRoles.includes('WAITER') || realmRoles.includes('ROLE_WAITER')) {
    role = 'WAITER';
  } else if (realmRoles.includes('KITCHEN') || realmRoles.includes('ROLE_KITCHEN')) {
    role = 'KITCHEN';
  } else if (username.toLowerCase().includes('waiter')) {
    role = 'WAITER';
  } else if (username.toLowerCase().includes('kitchen')) {
    role = 'KITCHEN';
  }

  let title = 'Quản trị viên Hệ thống';
  if (role === 'WAITER') title = 'Nhân viên Phục vụ Bàn';
  if (role === 'KITCHEN') title = 'Bếp Trưởng (KDS)';

  return {
    id: payload?.sub || `usr-${Date.now()}`,
    username,
    fullName: payload?.name || username,
    role,
    email,
    shift: 'Ca Sáng (08:00 - 16:00)',
    restaurantName: 'Chi nhánh Hoàng Cầu',
    title,
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150',
  };
}

/**
 * Performs POST /api/auth/login as specified in auth-api.md
 * @PostMapping("/login")
 * public ResponseEntity<?> login(@RequestParam String username, @RequestParam String password)
 */
export async function loginApi(username: string, password: string): Promise<LoginResponse> {
  const params = new URLSearchParams({
    username,
    password,
  });

  // POST request to /api/auth/login with params
  const url = `/api/auth/login?${params.toString()}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: params.toString(),
  });

  const text = await response.text();
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    data = { message: text };
  }

  if (!response.ok) {
    const errorMsg = data?.message || data?.error_description || data?.error || `Đăng nhập thất bại (HTTP ${response.status})`;
    throw new Error(errorMsg);
  }

  return data as LoginResponse;
}
