import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/authApi';

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = localStorage.getItem('civiclens_user') || sessionStorage.getItem('civiclens_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readStoredUser());
  const [loading, setLoading] = useState(true);

  const persistAuth = useCallback((token, userSummary, rememberMe = true) => {
    const primary = rememberMe ? localStorage : sessionStorage;
    const secondary = rememberMe ? sessionStorage : localStorage;
    secondary.removeItem('civiclens_token');
    secondary.removeItem('civiclens_user');
    primary.setItem('civiclens_token', token);
    primary.setItem('civiclens_user', JSON.stringify(userSummary));
    setUser(userSummary);
  }, []);

  const clearAuth = useCallback(() => {
    localStorage.removeItem('civiclens_token');
    localStorage.removeItem('civiclens_user');
    sessionStorage.removeItem('civiclens_token');
    sessionStorage.removeItem('civiclens_user');
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('civiclens_token') || sessionStorage.getItem('civiclens_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const res = await authApi.me();
      if (res?.success && res.data) {
        const storage = localStorage.getItem('civiclens_token') ? localStorage : sessionStorage;
        storage.setItem('civiclens_user', JSON.stringify(res.data));
        setUser(res.data);
        return res.data;
      }
      clearAuth();
      return null;
    } catch {
      clearAuth();
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearAuth]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // ignore if token already expired
    }
    clearAuth();
  }, [clearAuth]);

  const updateUserState = useCallback((updated) => {
    const storage = localStorage.getItem('civiclens_token') ? localStorage : sessionStorage;
    storage.setItem('civiclens_user', JSON.stringify(updated));
    setUser(updated);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        persistAuth,
        clearAuth,
        logout,
        refreshUser,
        updateUserState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

