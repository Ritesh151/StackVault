'use client';

import {
  createContext,
  useCallback,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useToast } from '@/components/ui/ToastProvider';
import { authService } from '@/services/auth.service';
import { ApiRequestError } from '@/types/api';
import type { LoginCredentials, User } from '@/types/auth';

export interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isLoggingOut: boolean;
  login: (credentials: LoginCredentials) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
  setUser: (user: User | null) => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  children: ReactNode;
  initialUser?: User | null;
  onRedirect?: (path: string) => void;
}

export function AuthProvider({
  children,
  initialUser = null,
  onRedirect,
}: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(initialUser);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const logoutInFlightRef = useRef(false);
  const { showToast } = useToast();

  const navigateHard = useCallback(
    (path: string) => {
      if (onRedirect) {
        onRedirect(path);
        return;
      }
      if (typeof window !== 'undefined') {
        window.location.assign(path);
      }
    },
    [onRedirect]
  );

  const login = useCallback(async (credentials: LoginCredentials) => {
    setIsLoading(true);
    try {
      const loggedInUser = await authService.login(credentials);
      setUser(loggedInUser);
      return loggedInUser;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    setIsLoading(true);
    try {
      const activeUser = await authService.getCurrentUser();
      setUser(activeUser);
      return activeUser;
    } catch (error) {
      if (
        error instanceof ApiRequestError &&
        (error.status === 401 || error.status === 403)
      ) {
        setUser(null);
      }
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    if (logoutInFlightRef.current) return;
    logoutInFlightRef.current = true;
    setIsLoggingOut(true);

    try {
      await authService.logout();
      setUser(null);
      showToast({
        title: 'Signed out',
        description: 'Your session has been ended securely.',
        variant: 'info',
      });
      navigateHard('/login');
    } catch {
      showToast({
        title: 'Logout warning',
        description: 'Session cleared locally; redirecting to login.',
        variant: 'error',
      });
      setUser(null);
      navigateHard('/login');
    } finally {
      logoutInFlightRef.current = false;
      setIsLoggingOut(false);
    }
  }, [navigateHard, showToast]);

  return (
    <AuthContext
      value={{
        user,
        isAuthenticated: user !== null,
        isLoading,
        isLoggingOut,
        login,
        logout,
        refreshUser,
        setUser,
      }}
    >
      {children}
    </AuthContext>
  );
}
