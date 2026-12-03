import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { setAuthToken, apiClient } from '../services/apiClient';

export interface UserProfile {
  sub: string;
  name: string;
  given_name?: string;
  family_name?: string;
  preferred_username?: string;
  email?: string;
  realm_access?: { roles: string[] };
  roles?: string[];
}

export interface AuthUser {
  access_token: string;
  refresh_token?: string;
  profile: UserProfile;
}

export interface RegisterData {
  username: string;
  email: string;
  password: string;
  fullName?: string;
  portal?: 'renter' | 'owner';
  phoneNumber?: string;
  emailOtp?: string;
  mobileOtp?: string;
}

export interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: Error | null;
  login: (username: string, password: string, portal?: 'renter' | 'owner') => Promise<{ success: boolean; user?: AuthUser; role?: 'renter' | 'owner'; error?: string }>;
  register: (data: RegisterData) => Promise<{ success: boolean; user?: AuthUser; role?: 'renter' | 'owner'; error?: string; message?: string }>;
  logout: () => void;
  signoutRedirect: () => Promise<void>;
  signinRedirect: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN_STORAGE_KEY = 'parklane_jwt_token';
const REFRESH_STORAGE_KEY = 'parklane_refresh_token';
const USER_STORAGE_KEY = 'parklane_user_profile';

// Helper to decode JWT payload safely in browser
export const parseJwt = (token: string): any => {
  try {
    const base64Url = token.split('.')[1];
    if (!base64Url) return null;
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    console.error('Failed to parse JWT payload', e);
    return null;
  }
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  // Initialize from localStorage on page load
  useEffect(() => {
    try {
      const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
      const storedRefresh = localStorage.getItem(REFRESH_STORAGE_KEY) || undefined;
      const storedProfileStr = localStorage.getItem(USER_STORAGE_KEY);

      if (storedToken) {
        const payload = parseJwt(storedToken);
        const isExpired = payload?.exp ? payload.exp * 1000 < Date.now() : false;

        if (!isExpired && payload) {
          const profile: UserProfile = storedProfileStr 
            ? JSON.parse(storedProfileStr) 
            : {
                sub: payload.sub || 'user',
                name: payload.name || payload.preferred_username || 'User',
                given_name: payload.given_name || payload.name || 'User',
                family_name: payload.family_name || '',
                preferred_username: payload.preferred_username || payload.name || 'user',
                email: payload.email || '',
                realm_access: payload.realm_access || { roles: [] },
                roles: payload.realm_access?.roles || []
              };

          setUser({
            access_token: storedToken,
            refresh_token: storedRefresh,
            profile
          });
          setAuthToken(storedToken);
        } else {
          // Token is expired, remove
          localStorage.removeItem(TOKEN_STORAGE_KEY);
          localStorage.removeItem(REFRESH_STORAGE_KEY);
          localStorage.removeItem(USER_STORAGE_KEY);
          setAuthToken(null);
        }
      }
    } catch (err) {
      console.error('Error restoring auth session', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = useCallback(async (
    username: string, 
    password: string, 
    portal: 'renter' | 'owner' = 'renter'
  ): Promise<{ success: boolean; user?: AuthUser; error?: string }> => {
    setIsLoading(true);
    setError(null);

    try {
      let tokenData: any = null;

      // First try backend auth endpoint
      try {
        const res = await apiClient.post('/auth/login', { username, password, portal });
        tokenData = res.data;
      } catch (backendErr: any) {
        // Fallback to direct Keycloak Direct Access Grant
        const params = new URLSearchParams();
        params.append('grant_type', 'password');
        params.append('client_id', 'parklend-frontend');
        params.append('username', username.trim());
        params.append('password', password.trim());

        const authHost = typeof window !== 'undefined' && window.location.hostname ? window.location.hostname : 'localhost';
        const kcRes = await fetch(`http://${authHost}:8180/realms/parklend/protocol/openid-connect/token`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          body: params.toString()
        });

        if (!kcRes.ok) {
          const errData = await kcRes.json().catch(() => ({}));
          throw new Error(errData.error_description || errData.error || 'Username or password is wrong. Please check your credentials and try again.');
        }

        tokenData = await kcRes.json();
      }

      if (!tokenData?.access_token) {
        throw new Error('No access token returned');
      }

      const token = tokenData.access_token;
      const refreshToken = tokenData.refresh_token;
      const payload = parseJwt(token) || {};

      const profile: UserProfile = {
        sub: payload.sub || username,
        name: payload.name || payload.preferred_username || username,
        given_name: payload.given_name || payload.name || username,
        family_name: payload.family_name || '',
        preferred_username: payload.preferred_username || username,
        email: payload.email || `${username}@parklend.com`,
        realm_access: payload.realm_access || { roles: [] },
        roles: payload.realm_access?.roles || []
      };

      const authUser: AuthUser = {
        access_token: token,
        refresh_token: refreshToken,
        profile
      };

      // Persist in localStorage
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
      if (refreshToken) localStorage.setItem(REFRESH_STORAGE_KEY, refreshToken);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(profile));

      // Inject into axios apiClient
      setAuthToken(token);
      setUser(authUser);
      setIsLoading(false);

      // Determine role from token roles
      const userRoles = payload.realm_access?.roles || [];
      const resolvedRole: 'owner' | 'renter' = userRoles.includes('ROLE_OWNER') ? 'owner' : 'renter';

      return { success: true, user: authUser, role: resolvedRole };
    } catch (err: any) {
      let msg = err.response?.data?.error || err.message || 'Username or password is wrong. Please check your credentials and try again.';
      const lower = msg.toLowerCase();
      if (
        lower.includes('invalid') || 
        lower.includes('failed') || 
        lower.includes('attempt') || 
        lower.includes('credential') || 
        lower.includes('unauthorized') || 
        lower.includes('bad request') ||
        err.response?.status === 401 ||
        err.response?.status === 400
      ) {
        msg = 'Username or password is wrong. Please check your credentials and try again.';
      }
      const loginErr = new Error(msg);
      setError(loginErr);
      setIsLoading(false);
      return { success: false, error: msg };
    }
  }, []);

  const register = useCallback(async (
    data: RegisterData
  ): Promise<{ success: boolean; user?: AuthUser; role?: 'renter' | 'owner'; error?: string; message?: string }> => {
    setIsLoading(true);
    setError(null);

    try {
      const res = await apiClient.post('/auth/register', data);
      const tokenData = res.data;

      // If token is returned immediately, auto log in
      if (tokenData?.access_token) {
        const token = tokenData.access_token;
        const refreshToken = tokenData.refresh_token;
        const payload = parseJwt(token) || {};

        const profile: UserProfile = {
          sub: payload.sub || data.username,
          name: data.fullName || payload.name || payload.preferred_username || data.username,
          given_name: payload.given_name || payload.name || data.username,
          family_name: payload.family_name || '',
          preferred_username: payload.preferred_username || data.username,
          email: data.email || payload.email || `${data.username}@parklend.com`,
          realm_access: payload.realm_access || { roles: [] },
          roles: payload.realm_access?.roles || (data.portal === 'owner' ? ['ROLE_OWNER'] : ['ROLE_RENTER'])
        };

        const authUser: AuthUser = {
          access_token: token,
          refresh_token: refreshToken,
          profile
        };

        localStorage.setItem(TOKEN_STORAGE_KEY, token);
        if (refreshToken) localStorage.setItem(REFRESH_STORAGE_KEY, refreshToken);
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(profile));

        setAuthToken(token);
        setUser(authUser);
        setIsLoading(false);

        const regRole = data.portal === 'owner' ? 'owner' : 'renter';
        return { success: true, user: authUser, role: regRole };
      }

      setIsLoading(false);
      return { success: true, role: data.portal, message: tokenData?.message || 'Registration successful! You can now sign in.' };
    } catch (err: any) {
      const msg = err.response?.data?.error || err.message || 'Registration failed. Please try again.';
      const regErr = new Error(msg);
      setError(regErr);
      setIsLoading(false);
      return { success: false, error: msg };
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(REFRESH_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setAuthToken(null);
    setUser(null);
    setError(null);
    window.location.href = '/login';
  }, []);

  const signoutRedirect = useCallback(async () => {
    logout();
  }, [logout]);

  const signinRedirect = useCallback(async () => {
    window.location.href = '/login';
  }, []);

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    error,
    login,
    register,
    logout,
    signoutRedirect,
    signinRedirect
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
