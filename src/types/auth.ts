import type { KeycloakRole } from './staff';

export interface JwtPayload {
  sub?: string;
  preferred_username?: string;
  name?: string;
  given_name?: string;
  family_name?: string;
  email?: string;
  email_verified?: boolean;
  realm_access?: {
    roles?: string[];
  };
  resource_access?: Record<string, { roles?: string[] }>;
  scope?: string;
  iss?: string;
  aud?: string | string[];
  exp?: number;
  iat?: number;
  jti?: string;
  session_state?: string;
  sid?: string;
  azp?: string;
  typ?: string;
  [key: string]: any;
}

export interface AuthUser {
  id: string;
  username: string;
  fullName: string;
  role: KeycloakRole;
  roles: KeycloakRole[];
  allRealmRoles: string[];
  resourceRoles: Record<string, string[]>;
  email: string;
  shift: string;
  restaurantName: string;
  avatarUrl?: string;
  title: string;
  tokenPayload?: JwtPayload;
  tokenExpiresAt?: number;
  tokenIssuedAt?: number;
  refreshTokenExpiresAt?: number;
}

export interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  refreshTokenString: string | null;
  refreshTokenExpiresAt: number | null;
  tokenPayload: JwtPayload | null;
  refreshTokenPayload: JwtPayload | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (username: string, password: string) => Promise<boolean>;
  refreshToken: () => Promise<boolean>;
  logout: () => Promise<void>;
  clearError: () => void;
}

