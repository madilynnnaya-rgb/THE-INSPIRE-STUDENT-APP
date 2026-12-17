import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { BatchId } from '../domain/academy';

export interface AuthUser {
  id: string;
  username: string;
  fullName: string;
  email: string;
  role: 'super_admin' | 'batch_admin' | 'student';
  batchScope: BatchId | null;
  mustChangePassword: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  needsSuperAdminClaim: boolean;
  loadingBootstrap: boolean;
  setSession: (token: string, user: AuthUser) => void;
  logout: () => Promise<void>;
  refreshBootstrap: () => Promise<void>;
  apiFetch: <T = unknown>(url: string, init?: RequestInit) => Promise<T>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Bearer token held strictly in React state/memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [needsSuperAdminClaim, setNeedsSuperAdminClaim] = useState(false);
  const [loadingBootstrap, setLoadingBootstrap] = useState(true);
  const tokenRef = useRef<string | null>(null);
  tokenRef.current = token;

  const refreshBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/bootstrap-status');
      if (res.ok) {
        const data = (await res.json()) as { needsSuperAdminClaim: boolean };
        setNeedsSuperAdminClaim(Boolean(data.needsSuperAdminClaim));
      }
    } catch {
      // ignore network error during initial probe
    } finally {
      setLoadingBootstrap(false);
    }
  }, []);

  useEffect(() => {
    void refreshBootstrap();
  }, [refreshBootstrap]);

  const setSession = useCallback((nextToken: string, nextUser: AuthUser) => {
    tokenRef.current = nextToken;
    setToken(nextToken);
    setUser(nextUser);
    setNeedsSuperAdminClaim(false);
  }, []);

  const logout = useCallback(async () => {
    const activeToken = tokenRef.current;
    tokenRef.current = null;
    setToken(null);
    setUser(null);
    if (activeToken) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${activeToken}` },
        });
      } catch {
        // ignore logout cleanup error
      }
    }
  }, []);

  const apiFetch = useCallback(async <T = unknown>(url: string, init?: RequestInit): Promise<T> => {
    const headers = new Headers(init?.headers || {});
    if (tokenRef.current) {
      headers.set('Authorization', `Bearer ${tokenRef.current}`);
    }
    if (init?.body && typeof init.body === 'string' && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    const res = await fetch(url, { ...init, headers });
    const text = await res.text();
    let parsed: Record<string, unknown> = {};
    try {
      parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    } catch {
      parsed = {};
    }
    if (!res.ok) {
      throw new Error((parsed.error as string) || `Request failed (${res.status})`);
    }
    return parsed as T;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        needsSuperAdminClaim,
        loadingBootstrap,
        setSession,
        logout,
        refreshBootstrap,
        apiFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
