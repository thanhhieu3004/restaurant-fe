import React, { createContext, useContext, useState, useEffect } from 'react';
import type { AuthUser, AuthContextType } from '../types/auth';
import { loginApi, extractUserFromToken } from '../services/authApi';

const AUTH_STORAGE_KEY = 'restaurant_os_auth_user';
const TOKEN_STORAGE_KEY = 'restaurant_os_auth_token';
const REFRESH_TOKEN_STORAGE_KEY = 'restaurant_os_refresh_token';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Restore stored session on mount
  useEffect(() => {
    const initAuth = async () => {
      try {
        const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
        const storedUser = localStorage.getItem(AUTH_STORAGE_KEY);

        if (storedToken) {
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
      } catch (err) {
        console.error('Failed to restore auth session:', err);
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (username: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await loginApi(username, password);

      const accessToken = data.access_token || data.body?.access_token;
      const refreshToken = data.refresh_token || data.body?.refresh_token;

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
        isAuthenticated: !!user,
        isLoading,
        error,
        login,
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
