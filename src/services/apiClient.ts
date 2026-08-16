import { refreshTokenApi, logoutApi } from './identityApi';
import { extractUserFromToken, calculateRefreshTokenExpiresAt } from './authApi';

const TOKEN_STORAGE_KEY = 'restaurant_os_auth_token';
const REFRESH_TOKEN_STORAGE_KEY = 'restaurant_os_refresh_token';
const REFRESH_EXPIRES_AT_KEY = 'restaurant_os_refresh_expires_at';
const AUTH_STORAGE_KEY = 'restaurant_os_auth_user';

export const TOKEN_REFRESHED_EVENT = 'restaurant_os_token_refreshed';
export const AUTH_LOGOUT_EVENT = 'restaurant_os_auth_logout';

let isRefreshing = false;
let refreshPromise: Promise<string | null> | null = null;

/**
 * Executes token refresh using stored refresh token.
 * Prevents concurrent refresh requests by sharing a single active Promise.
 */
export async function performTokenRefresh(): Promise<string | null> {
  if (isRefreshing && refreshPromise) {
    return refreshPromise;
  }

  isRefreshing = true;

  refreshPromise = (async () => {
    try {
      const storedRefreshToken = localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
      const storedExpiresAt = localStorage.getItem(REFRESH_EXPIRES_AT_KEY);

      if (!storedRefreshToken || !storedRefreshToken.trim()) {
        console.warn('[AutoRefreshToken] Không tìm thấy refresh_token hợp lệ trong localStorage');
        await handleRefreshFailure();
        return null;
      }

      // Check if refresh token is already expired
      if (storedExpiresAt) {
        const expiresAtNum = Number(storedExpiresAt);
        if (!isNaN(expiresAtNum) && Date.now() >= expiresAtNum) {
          console.warn('[AutoRefreshToken] Refresh token đã hết hạn. Đang gọi API logout...');
          await handleRefreshFailure(storedRefreshToken);
          return null;
        }
      }

      console.log('[AutoRefreshToken] Nhận phản hồi 401 Unauthorized. Đang tự động làm mới access token...');
      const responseData = await refreshTokenApi(storedRefreshToken);

      const tokenBody = responseData?.body || responseData;
      const newAccessToken = tokenBody?.access_token;
      const newRefreshToken = tokenBody?.refresh_token;
      const refreshExpiresIn = tokenBody?.refresh_expires_in;

      if (!newAccessToken) {
        console.error('[AutoRefreshToken] Dữ liệu trả về không chứa access_token mới:', responseData);
        await handleRefreshFailure(storedRefreshToken);
        return null;
      }

      // Save updated tokens
      localStorage.setItem(TOKEN_STORAGE_KEY, newAccessToken);
      if (newRefreshToken) {
        localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, newRefreshToken);
      }

      // Save refresh expiration timestamp
      const newRefreshExpiresAt = calculateRefreshTokenExpiresAt(
        newRefreshToken || storedRefreshToken,
        refreshExpiresIn
      );
      if (newRefreshExpiresAt) {
        localStorage.setItem(REFRESH_EXPIRES_AT_KEY, String(newRefreshExpiresAt));
      }

      // Update cached user payload
      try {
        const storedUserJson = localStorage.getItem(AUTH_STORAGE_KEY);
        const oldUsername = storedUserJson ? JSON.parse(storedUserJson)?.username : undefined;
        const updatedUser = extractUserFromToken(newAccessToken, oldUsername);
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updatedUser));
      } catch (e) {
        console.warn('[AutoRefreshToken] Không thể giải mã user từ token mới:', e);
      }

      console.log('[AutoRefreshToken] Làm mới token thành công!');

      window.dispatchEvent(
        new CustomEvent(TOKEN_REFRESHED_EVENT, {
          detail: {
            accessToken: newAccessToken,
            refreshToken: newRefreshToken || storedRefreshToken,
            refreshTokenExpiresAt: newRefreshExpiresAt,
          },
        })
      );

      return newAccessToken;
    } catch (error) {
      console.error('[AutoRefreshToken] Lỗi trong quá trình làm mới token:', error);
      const storedRefreshToken = localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
      await handleRefreshFailure(storedRefreshToken);
      return null;
    } finally {
      isRefreshing = false;
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

async function handleRefreshFailure(refreshTokenToRevoke?: string | null) {
  if (refreshTokenToRevoke) {
    try {
      await logoutApi(refreshTokenToRevoke);
    } catch {
      // ignore
    }
  }

  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
  localStorage.removeItem(REFRESH_EXPIRES_AT_KEY);
  localStorage.removeItem(AUTH_STORAGE_KEY);

  window.dispatchEvent(new CustomEvent(AUTH_LOGOUT_EVENT));
}

/**
 * Determines if URL is an authentication / token endpoint (login, refresh, logout)
 */
function isAuthEndpoint(url: string): boolean {
  const lowerUrl = url.toLowerCase();
  return (
    lowerUrl.includes('/refresh') ||
    lowerUrl.includes('/login') ||
    lowerUrl.includes('/logout')
  );
}

/**
 * Standard fetch wrapper with automatic 401 handling & token refresh
 */
export async function fetchWithAuth(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const urlString =
    typeof input === 'string'
      ? input
      : input instanceof URL
      ? input.toString()
      : input.url;

  const options: RequestInit = { ...init };
  const headers = new Headers(options.headers || {});

  // Automatically attach Bearer token if present in localStorage and not explicitly set
  const currentToken = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (currentToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${currentToken}`);
  }

  options.headers = headers;

  // Make original call
  let response = await fetch(input, options);

  // If status is 401 Unauthorized and request is not an auth/refresh endpoint
  if (response.status === 401 && !isAuthEndpoint(urlString)) {
    console.warn(`[fetchWithAuth] HTTP 401 khi gọi ${urlString}. Đang khởi chạy tự động refresh token...`);

    const newAccessToken = await performTokenRefresh();

    if (newAccessToken) {
      // Retry call with new Bearer token
      const retryHeaders = new Headers(options.headers || {});
      retryHeaders.set('Authorization', `Bearer ${newAccessToken}`);
      options.headers = retryHeaders;

      console.log(`[fetchWithAuth] Đang gọi lại API ${urlString} với token mới...`);
      response = await fetch(input, options);
    }
  }

  return response;
}
