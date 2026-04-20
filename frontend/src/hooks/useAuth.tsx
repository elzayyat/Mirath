import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from '@/lib/api';

export type UserRole = 'EndUser' | 'Lawyer' | 'Admin';
export type AccountStatus = 'PendingVerification' | 'Active' | 'Suspended' | 'Locked' | 'Deactivated';
export type AuthProvider = 'EmailPassword' | 'Google';
export type SubscriptionPlanType = 'NormalUser' | 'Lawyer' | 'Admin';
export type SubscriptionStatus = 'Pending' | 'Active' | 'Suspended' | 'Cancelled' | 'Expired';

export interface SubscriptionSummary {
  subscriptionId: string | null;
  planType: SubscriptionPlanType | null;
  planName: string | null;
  status: SubscriptionStatus | null;
  casesUsedThisPeriod: number;
  monthlyCaseLimit: number;
  usagePeriodEnd: string | null;
  hasAdvancedCalculator: boolean;
  hasPdfExports: boolean;
  hasPrioritySupport: boolean;
  hasClientManagement: boolean;
  hasAdminAccess: boolean;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  status: AccountStatus;
  authProvider: AuthProvider;
  isEmailVerified: boolean;
  isTwoFactorEnabled: boolean;
  defaultMadhab: string;
  language: string;
  subscription: SubscriptionSummary | null;
}

interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  user: AuthUser;
}

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  signUp: (payload: { email: string; password: string; fullName: string; phoneNumber?: string; planType: SubscriptionPlanType }) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const ACCESS_TOKEN_KEY = 'mirath_access_token';
const REFRESH_TOKEN_KEY = 'mirath_refresh_token';
const EXPIRES_AT_KEY = 'mirath_access_token_expires_at';

const persistSession = (payload: AuthResponse) => {
  localStorage.setItem(ACCESS_TOKEN_KEY, payload.accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, payload.refreshToken);
  localStorage.setItem(EXPIRES_AT_KEY, payload.expiresAt);
};

const clearSession = () => {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(EXPIRES_AT_KEY);
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = async () => {
    const response = await api.get<AuthUser>('/auth/me');
    setUser(response.data);
  };

  useEffect(() => {
    const tryRestoreSession = async () => {
      const accessToken = localStorage.getItem(ACCESS_TOKEN_KEY);
      const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);

      if (!accessToken || !refreshToken) {
        setLoading(false);
        return;
      }

      try {
        await refreshProfile();
      } catch {
        try {
          const response = await api.post<AuthResponse>('/auth/refresh-token', { refreshToken });
          persistSession(response.data);
          setUser(response.data.user);
        } catch {
          clearSession();
          setUser(null);
        }
      } finally {
        setLoading(false);
      }
    };

    void tryRestoreSession();
  }, []);

  const signUp = async (payload: { email: string; password: string; fullName: string; phoneNumber?: string; planType: SubscriptionPlanType }) => {
    try {
      const response = await api.post<AuthResponse>('/auth/register', payload);
      persistSession(response.data);
      setUser(response.data.user);
      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const response = await api.post<AuthResponse>('/auth/login', { email, password });
      persistSession(response.data);
      setUser(response.data.user);
      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signOut = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore logout failures and clear local session anyway.
    } finally {
      clearSession();
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, signUp, signIn, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
