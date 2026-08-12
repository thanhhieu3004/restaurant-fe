import type { KeycloakRole } from './staff';

export interface AuthUser {
  id: string;
  username: string;
  fullName: string;
  role: KeycloakRole;
  email: string;
  shift: string;
  restaurantName: string;
  avatarUrl?: string;
  title: string;
}

export interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  clearError: () => void;
}
