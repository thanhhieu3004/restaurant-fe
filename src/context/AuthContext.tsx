import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import type { AuthUser, AuthContextType, JwtPayload } from '../types/auth';
import { loginApi, extractUserFromToken, parseJwtPayload, calculateRefreshTokenExpiresAt } from '../services/authApi';
import { refreshTokenApi, logoutApi } from '../services/identityApi';
import { TOKEN_REFRESHED_EVENT, AUTH_LOGOUT_EVENT } from '../services/apiClient';

const AUTH_STORAGE_KEY = 'restaurant_os_auth_user';
const TOKEN_STORAGE_KEY = 'restaurant_os_auth_token';
const REFRESH_TOKEN_STORAGE_KEY = 'restaurant_os_refresh_token';
const REFRESH_EXPIRES_AT_KEY = 'restaurant_os_refresh_expires_at';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [refreshTokenString, setRefreshTokenString] = useState<string | null>(null);
  const [refreshTokenExpiresAt, setRefreshTokenExpiresAt] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Keep a ref to avoid stale closures in interval/listeners
  const isLoggingOutRef = useRef<boolean>(false);

  const clearAuthStorage = useCallback(() => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
    localStorage.removeItem(REFRESH_EXPIRES_AT_KEY);
  }, []);

  const handleAutoLogout = useCallback(
    async (reasonMessage = 'Phiên làm việc đã hết hạn do Refresh Token hết hiệu lực. Hệ thống đã tự động đăng xuất để bảo mật.') => {
      if (isLoggingOutRef.current) return;
      isLoggingOutRef.current = true;

      console.warn('[AuthContext] Bắt đầu quy trình tự động đăng xuất do Refresh Token hết hạn:', reasonMessage);

      const storedRefreshToken = localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);

      try {
        if (storedRefreshToken) {
          await logoutApi(storedRefreshToken);
        }
      } catch (err) {
        console.warn('[AuthContext] Lỗi khi gọi API logout:', err);
      } finally {
        clearAuthStorage();
        setUser(null);
        setToken(null);
        setRefreshTokenString(null);
        setRefreshTokenExpiresAt(null);
        setError(reasonMessage);
        isLoggingOutRef.current = false;
      }
    },
    [clearAuthStorage]
  );

  const refreshToken = useCallback(async (): Promise<boolean> => {
    try {
      const storedRefreshToken = localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
      if (!storedRefreshToken) {
        return false;
      }

      // Check if refresh token already expired before sending request
      const storedExpiresAt = localStorage.getItem(REFRESH_EXPIRES_AT_KEY);
      if (storedExpiresAt) {
        const expiresAtNum = Number(storedExpiresAt);
        if (!isNaN(expiresAtNum) && Date.now() >= expiresAtNum) {
          await handleAutoLogout('Refresh Token đã hết hạn. Hệ thống đã tự động đăng xuất.');
          return false;
        }
      }

      const data = await refreshTokenApi(storedRefreshToken);
      const tokenBody = data?.body || data;
      const newAccessToken = tokenBody?.access_token;
      const newRefreshToken = tokenBody?.refresh_token;
      const refreshExpiresIn = tokenBody?.refresh_expires_in;

      if (!newAccessToken) {
        return false;
      }

      const extractedUser = extractUserFromToken(newAccessToken, user?.username);
      const effectiveRefreshToken = newRefreshToken || storedRefreshToken;
      const newRefreshExpiresAt = calculateRefreshTokenExpiresAt(
        effectiveRefreshToken,
        refreshExpiresIn
      );

      setUser(extractedUser);
      setToken(newAccessToken);
      setRefreshTokenString(effectiveRefreshToken);
      setRefreshTokenExpiresAt(newRefreshExpiresAt);

      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(extractedUser));
      localStorage.setItem(TOKEN_STORAGE_KEY, newAccessToken);
      if (newRefreshToken) {
        localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, newRefreshToken);
      }
      if (newRefreshExpiresAt) {
        localStorage.setItem(REFRESH_EXPIRES_AT_KEY, String(newRefreshExpiresAt));
      }

      return true;
    } catch (err) {
      console.error('Lỗi làm mới token (Refresh Token):', err);
      return false;
    }
  }, [user?.username, handleAutoLogout]);

  // Listen for auto-refresh and logout events dispatched by apiClient
  useEffect(() => {
    const handleTokenRefreshed = (e: Event) => {
      const customEvent = e as CustomEvent<{
        accessToken?: string;
        refreshToken?: string;
        refreshTokenExpiresAt?: number;
      }>;
      const newAccessToken = customEvent.detail?.accessToken;
      const newRefreshToken = customEvent.detail?.refreshToken;
      const newExpiresAt = customEvent.detail?.refreshTokenExpiresAt;

      if (newAccessToken) {
        try {
          const extractedUser = extractUserFromToken(newAccessToken, user?.username);
          setUser(extractedUser);
          setToken(newAccessToken);
          if (newRefreshToken) setRefreshTokenString(newRefreshToken);
          if (newExpiresAt) setRefreshTokenExpiresAt(newExpiresAt);
        } catch (err) {
          console.error('Error updating user state after auto token refresh:', err);
        }
      }
    };

    const handleAuthLogout = () => {
      setUser(null);
      setToken(null);
      setRefreshTokenString(null);
      setRefreshTokenExpiresAt(null);
    };

    window.addEventListener(TOKEN_REFRESHED_EVENT, handleTokenRefreshed);
    window.addEventListener(AUTH_LOGOUT_EVENT, handleAuthLogout);

    return () => {
      window.removeEventListener(TOKEN_REFRESHED_EVENT, handleTokenRefreshed);
      window.removeEventListener(AUTH_LOGOUT_EVENT, handleAuthLogout);
    };
  }, [user?.username]);

  // Restore stored session on mount & attempt refresh if access token expired
  useEffect(() => {
    const initAuth = async () => {
      try {
        const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
        const storedUser = localStorage.getItem(AUTH_STORAGE_KEY);
        const storedRefreshToken = localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
        const storedExpiresAt = localStorage.getItem(REFRESH_EXPIRES_AT_KEY);

        if (storedRefreshToken) {
          setRefreshTokenString(storedRefreshToken);
          let expiresAt: number | null = storedExpiresAt ? Number(storedExpiresAt) : null;
          if (!expiresAt || isNaN(expiresAt)) {
            expiresAt = calculateRefreshTokenExpiresAt(storedRefreshToken);
            if (expiresAt) {
              localStorage.setItem(REFRESH_EXPIRES_AT_KEY, String(expiresAt));
            }
          }
          setRefreshTokenExpiresAt(expiresAt);

          // Check if refresh token is already expired on initial load
          if (expiresAt && Date.now() >= expiresAt) {
            console.warn('[AuthContext] Refresh token đã hết hạn từ trước. Đang tự động đăng xuất...');
            await handleAutoLogout('Phiên làm việc trước đó đã hết hạn do Refresh Token hết hiệu lực.');
            return;
          }
        }

        if (storedToken) {
          const payload = parseJwtPayload(storedToken);
          const isExpired = payload?.exp ? payload.exp * 1000 < Date.now() : false;

          if (isExpired && storedRefreshToken) {
            const success = await refreshToken();
            if (!success) {
              clearAuthStorage();
            }
          } else {
            setToken(storedToken);
            if (storedUser) {
              try {
                const parsedUser: AuthUser = JSON.parse(storedUser);
                setUser(parsedUser);
              } catch {
                const extracted = extractUserFromToken(storedToken);
                setUser(extracted);
              }
            } else {
              const extracted = extractUserFromToken(storedToken);
              setUser(extracted);
            }
          }
        }
      } catch (err) {
        console.error('Failed to restore auth session:', err);
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, [refreshToken, handleAutoLogout, clearAuthStorage]);

  // Active check timer: Automatically logout if user stays on page past refresh token expiration
  useEffect(() => {
    if (!user || !refreshTokenExpiresAt) return;

    const checkExpiration = () => {
      if (Date.now() >= refreshTokenExpiresAt) {
        handleAutoLogout('Phiên làm việc đã hết hạn (Refresh Token hết hạn). Hệ thống đã tự động đăng xuất để bảo mật.');
      }
    };

    // Immediate check
    checkExpiration();

    // Regular interval check every 1 second
    const intervalId = setInterval(checkExpiration, 1000);

    // Also check immediately when browser tab becomes active or focused
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkExpiration();
      }
    };
    const handleWindowFocus = () => {
      checkExpiration();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, [user, refreshTokenExpiresAt, handleAutoLogout]);

  const tokenPayload: JwtPayload | null = useMemo(() => {
    if (user?.tokenPayload) return user.tokenPayload;
    if (token) return parseJwtPayload(token);
    return null;
  }, [user?.tokenPayload, token]);

  const refreshTokenPayload: JwtPayload | null = useMemo(() => {
    if (refreshTokenString) return parseJwtPayload(refreshTokenString);
    const stored = localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
    if (stored) return parseJwtPayload(stored);
    return null;
  }, [refreshTokenString]);

  const login = async (username: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await loginApi(username, password);
      const tokenBody = data.body || (data as any);
      const accessToken = tokenBody?.access_token;
      const refreshTokenValue = tokenBody?.refresh_token;
      const refreshExpiresIn = tokenBody?.refresh_expires_in;

      if (!accessToken) {
        throw new Error(data.message || 'Không nhận được mã xác thực (access_token) từ máy chủ!');
      }

      const extractedUser = extractUserFromToken(accessToken, username);
      const refreshExpiresAtTimestamp = calculateRefreshTokenExpiresAt(
        refreshTokenValue,
        refreshExpiresIn
      );

      setUser(extractedUser);
      setToken(accessToken);
      setRefreshTokenString(refreshTokenValue || null);
      setRefreshTokenExpiresAt(refreshExpiresAtTimestamp);

      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(extractedUser));
      localStorage.setItem(TOKEN_STORAGE_KEY, accessToken);
      if (refreshTokenValue) {
        localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, refreshTokenValue);
      }
      if (refreshExpiresAtTimestamp) {
        localStorage.setItem(REFRESH_EXPIRES_AT_KEY, String(refreshExpiresAtTimestamp));
      }

      setIsLoading(false);
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi kết nối máy chủ backend!';
      setError(msg);
      setIsLoading(false);
      return false;
    }
  };

  /**
   * Manual logout action (triggered when clicking the logout button)
   * Calls POST /identity/api/identity/logout?refreshToken={refreshToken} according to identity-api.md
   */
  const logout = async () => {
    setIsLoading(true);
    const currentRefreshToken = refreshTokenString || localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);

    try {
      if (currentRefreshToken) {
        console.log('[AuthContext] Đang gọi API logout của identity service:', currentRefreshToken);
        await logoutApi(currentRefreshToken);
      }
    } catch (err) {
      console.warn('[AuthContext] Lỗi khi gọi API logout:', err);
    } finally {
      clearAuthStorage();
      setUser(null);
      setToken(null);
      setRefreshTokenString(null);
      setRefreshTokenExpiresAt(null);
      setIsLoading(false);
    }
  };

  const clearError = () => setError(null);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        refreshTokenString,
        refreshTokenExpiresAt,
        tokenPayload,
        refreshTokenPayload,
        isAuthenticated: !!user,
        isLoading,
        error,
        login,
        refreshToken,
        logout,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

