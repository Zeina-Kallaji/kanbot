import { useEffect, useState, useCallback, useRef } from 'react';
import type { ReactNode } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { AuthContext } from './AuthContext';
import type { User } from '../../types/api';
import { me } from '../../api/auth';
import { ApiError, setUnauthorizedCallback } from '../../api/client';
import ErrorState from '../../components/ErrorState';
import LoadingSpinner from '../../components/LoadingSpinner';
import { toast } from '../../lib/toast';

const TOKEN_KEY = 'kanbot_token';

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  /** Why the saved session could not be checked, when the server did not reject it. */
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const [attempt, setAttempt] = useState(0);
  const lastAttemptRef = useRef<number | null>(null);
  const queryClient = useQueryClient();

  /**
   * Handle session expiration (401 from any API call)
   * Memoized to avoid unnecessary effect re-runs
   */
  const handleSessionExpired = useCallback(() => {
    setUser(null);
    localStorage.removeItem(TOKEN_KEY);
    queryClient.clear();
    toast.warning('Your session has expired. Please log in again.');
    const returnUrl = location.pathname + location.search;
    navigate(`/login?redirect=${encodeURIComponent(returnUrl)}`, { replace: true });
  }, [navigate, location.pathname, location.search, queryClient]);

  /**
   * Restore the saved session (AUTH-3), on mount and on each retry. Only a 401
   * ends it; when the server is down the token is kept and the user can retry.
   * The ref prevents a second request in React StrictMode.
   */
  useEffect(() => {
    if (lastAttemptRef.current === attempt) return;
    lastAttemptRef.current = attempt;

    const restoreSession = async () => {
      if (!localStorage.getItem(TOKEN_KEY)) {
        setIsLoading(false);
        return;
      }
      try {
        const response = await me();
        setUser(response.user);
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          localStorage.removeItem(TOKEN_KEY);
          setUser(null);
        } else {
          setRestoreError(error instanceof Error ? error.message : 'Please try again.');
        }
      } finally {
        setIsLoading(false);
      }
    };

    void restoreSession();
  }, [attempt]);

  const retryRestore = () => {
    setRestoreError(null);
    setIsLoading(true);
    setAttempt((current) => current + 1);
  };

  /**
   * Register unauthorized callback with API client
   * Updates when callback changes
   */
  useEffect(() => {
    setUnauthorizedCallback(handleSessionExpired);
  }, [handleSessionExpired]);

  /**
   * Login - called after successful authentication
   */
  const login = useCallback((token: string, userData: User) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(userData);
  }, []);

  /**
   * Logout - clears session and redirects to login
   */
  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    queryClient.clear();
    navigate('/login', { replace: true });
    toast.info('You have been logged out.');
  }, [navigate, queryClient]);

  if (isLoading) {
    return <LoadingSpinner fullPage message="Loading your session..." />;
  }

  if (restoreError) {
    return <ErrorState title="Couldn't load your session" message={restoreError} onRetry={retryRestore} />;
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}