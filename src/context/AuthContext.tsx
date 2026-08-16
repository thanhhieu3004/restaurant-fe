import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import type { AuthUser, AuthContextType, JwtPayload } from '../types/auth';
import { loginApi, extractUserFromToken, parseJwtPayload } from '../services/authApi';
import { refreshTokenApi } from '../services/identityApi';

const AUTH_STORAGE_KEY = 'restaurant_os_auth_user';
const TOKEN_STORAGE_KEY = 'restaurant_os_auth_token';
const REFRESH_TOKEN_STORAGE_KEY = 'restaurant_os_refresh_token';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refreshToken = useCallback(async (): Promise<boolean> => {
    try {
      const storedRefreshToken = localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
      if (!storedRefreshToken) {
        return false;
      }
      const data = await refreshTokenApi(storedRefreshToken);
      const tokenBody = data?.body || data;
      const newAccessToken = tokenBody?.access_token;
      const newRefreshToken = tokenBody?.refresh_token;

      if (!newAccessToken) {
        return false;
      }

      const extractedUser = extractUserFromToken(newAccessToken, user?.username);
      setUser(extractedUser);
      setToken(newAccessToken);

      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(extractedUser));
      localStorage.setItem(TOKEN_STORAGE_KEY, newAccessToken);
      if (newRefreshToken) {
        localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, newRefreshToken);
      }
      return true;
    } catch (err) {
      console.error('Lỗi làm mới token (Refresh Token):', err);
      return false;
    }
  }, [user?.username]);

  // Restore stored session on mount & attempt refresh if expired
  useEffect(() => {
    const initAuth = async () => {
      try {
        const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
        const storedUser = localStorage.getItem(AUTH_STORAGE_KEY);
        const storedRefreshToken = localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);

        if (storedToken) {
          const payload = parseJwtPayload(storedToken);
          const isExpired = payload?.exp ? payload.exp * 1000 < Date.now() : false;

          if (isExpired && storedRefreshToken) {
            const success = await refreshToken();
            if (!success) {
              localStorage.removeItem(AUTH_STORAGE_KEY);
              localStorage.removeItem(TOKEN_STORAGE_KEY);
              localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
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
  }, [refreshToken]);

  const tokenPayload: JwtPayload | null = useMemo(() => {
    if (user?.tokenPayload) return user.tokenPayload;
    if (token) return parseJwtPayload(token);
    return null;
  }, [user?.tokenPayload, token]);

  const login = async (username: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await loginApi(username, password);
      const tokenBody = data.body;
      const accessToken = tokenBody?.access_token;
      const refreshToken = tokenBody?.refresh_token;

      if (!accessToken) {
        throw new Error(data.message || 'Không nhận được mã xác thực (access_token) từ máy chủ!');
      }

      const extractedUser = extractUserFromToken(accessToken, username);

      setUser(extractedUser);
      setToken(accessToken);

      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(extractedUser));
      localStorage.setItem(TOKEN_STORAGE_KEY, accessToken);
      if (refreshToken) {
        localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, refreshToken);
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

  const logout = async () => {
    setIsLoading(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    } finally {
      setUser(null);
      setToken(null);
      localStorage.removeItem(AUTH_STORAGE_KEY);
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
      setIsLoading(false);
    }
  };

  const clearError = () => setError(null);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        tokenPayload,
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
