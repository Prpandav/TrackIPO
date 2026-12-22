import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import apiClient, { AUTH_EXPIRED_EVENT } from '../api/client';

const AuthContext = createContext(null);

const TOKEN_KEY = 'token';
const USER_KEY = 'user';
// Silently renew token when issued over 12h ago or within 15 days of expiry
const REFRESH_MIN_AGE_MS = 12 * 60 * 60 * 1000;
const REFRESH_WINDOW_MS = 15 * 24 * 60 * 60 * 1000;

function parseJwtPayload(token) {
  try {
    const parts = String(token || '').split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

function isTokenExpired(token) {
  const payload = parseJwtPayload(token);
  if (!payload || typeof payload.exp !== 'number') return false;
  return payload.exp * 1000 <= Date.now();
}

function shouldRefreshToken(token) {
  const payload = parseJwtPayload(token);
  if (!payload) return false;
  const now = Date.now();
  const expMs = typeof payload.exp === 'number' ? payload.exp * 1000 : null;
  const iatMs = typeof payload.iat === 'number' ? payload.iat * 1000 : null;

  if (expMs !== null && expMs - now <= REFRESH_WINDOW_MS) return true;
  if (iatMs !== null && now - iatMs >= REFRESH_MIN_AGE_MS) return true;
  return false;
}

function readCachedUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function persistSession(token, userData) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (userData) localStorage.setItem(USER_KEY, JSON.stringify(userData));
  } catch {}
}

function clearSession() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {}
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token || isTokenExpired(token)) {
      return null;
    }
    return readCachedUser();
  });

  const [loading, setLoading] = useState(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return false;
    if (isTokenExpired(token)) return false;
    // If we already have a cached user for a non-expired token, boot instantly
    return !readCachedUser();
  });

  const maybeRefreshToken = useCallback(async (token) => {
    if (!token || !shouldRefreshToken(token)) return;
    try {
      const res = await apiClient.post('/auth/refresh');
      if (res.data?.access_token) {
        localStorage.setItem(TOKEN_KEY, res.data.access_token);
      }
    } catch (err) {
      // Gracefully ignore 404 (older backend) or transient offline/cold-start errors.
      // Genuine 401 is handled by apiClient interceptor via AUTH_EXPIRED_EVENT.
      const status = err.response?.status;
      if (status && status !== 404 && status !== 401 && status < 500) {
        console.warn('Token refresh skipped:', status);
      }
    }
  }, []);

  const verifySession = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token || isTokenExpired(token)) {
      clearSession();
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const res = await apiClient.get('/auth/me');
      persistSession(null, res.data);
      setUser(res.data);
      await maybeRefreshToken(token);
    } catch (err) {
      const status = err.response?.status;
      // ONLY wipe the session on real auth rejections (401/403).
      // Preserve token across offline launches, mobile network drops, or 5xx cold starts.
      if (status === 401 || status === 403) {
        clearSession();
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, [maybeRefreshToken]);

  useEffect(() => {
    verifySession();
  }, [verifySession]);

  // Listen for 401 expiry events, foreground resumes, and multi-tab sign-out
  useEffect(() => {
    const handleAuthExpired = () => {
      clearSession();
      setUser(null);
      setLoading(false);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && localStorage.getItem(TOKEN_KEY)) {
        verifySession();
      }
    };

    const handleOnline = () => {
      if (localStorage.getItem(TOKEN_KEY)) {
        verifySession();
      }
    };

    const handleStorage = (e) => {
      if (e.key === TOKEN_KEY && !e.newValue) {
        setUser(null);
      }
    };

    window.addEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', handleOnline);
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('storage', handleStorage);
    };
  }, [verifySession]);

  const login = async (email, password) => {
    const res = await apiClient.post('/auth/login', { email, password });
    const token = res.data.access_token;
    localStorage.setItem(TOKEN_KEY, token);
    const userRes = await apiClient.get('/auth/me');
    persistSession(token, userRes.data);
    setUser(userRes.data);
    return userRes.data;
  };

  const register = async (email, password) => {
    await apiClient.post('/auth/register', { email, password });
    return await login(email, password);
  };

  const loginWithGoogle = async (credential) => {
    const res = await apiClient.post('/auth/google', { credential });
    const token = res.data.access_token;
    localStorage.setItem(TOKEN_KEY, token);
    const userRes = await apiClient.get('/auth/me');
    persistSession(token, userRes.data);
    setUser(userRes.data);
    return userRes.data;
  };

  const logout = () => {
    clearSession();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, loginWithGoogle, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
