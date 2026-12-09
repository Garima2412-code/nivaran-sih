import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthContext } from '../hooks/useAuth';
import {
  clearAuthSession,
  extractApiError,
  getStoredToken,
  getStoredUser,
  isTokenExpired,
  persistAuthSession,
  updateStoredUser,
} from '../services/api';
import { loginRequest, registerRequest } from '../services/authService';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const token = getStoredToken();
    if (!token || isTokenExpired(token)) {
      clearAuthSession();
      return null;
    }
    return getStoredUser();
  });

  const [sessionNotice, setSessionNotice] = useState('');

  useEffect(() => {
    const handleExpired = () => {
      setUser(null);
      setSessionNotice('Your session has expired. Please sign in again to continue.');
    };
    window.addEventListener('jansahay:auth-expired', handleExpired);
    return () => window.removeEventListener('jansahay:auth-expired', handleExpired);
  }, []);

  const login = useCallback(async ({ email, password, rememberMe = true }) => {
    try {
      const data = await loginRequest({ email, password });
      persistAuthSession(data, rememberMe);
      const { token: _token, ...profile } = data;
      setUser(profile);
      setSessionNotice('');
      return { ok: true, user: profile };
    } catch (error) {
      return { ok: false, error: extractApiError(error, 'Invalid email or password.') };
    }
  }, []);

  const register = useCallback(async ({ name, email, password, rememberMe = true }) => {
    try {
      const data = await registerRequest({ name, email, password });
      persistAuthSession(data, rememberMe);
      const { token: _token, ...profile } = data;
      setUser(profile);
      setSessionNotice('');
      return { ok: true, user: profile };
    } catch (error) {
      return { ok: false, error: extractApiError(error, 'Registration failed. Please check your details.') };
    }
  }, []);

  const logout = useCallback(() => {
    clearAuthSession();
    setUser(null);
  }, []);

  const clearNotice = useCallback(() => {
    setSessionNotice('');
  }, []);

  const updateUserProfile = useCallback((profileUpdates) => {
    setUser((prev) => {
      const next = { ...(prev || {}), ...profileUpdates };
      updateStoredUser(next);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      role: user?.role || null,
      isStaff: user?.role === 'officer' || user?.role === 'admin',
      isAdmin: user?.role === 'admin',
      sessionNotice,
      clearNotice,
      login,
      register,
      logout,
      updateUserProfile,
    }),
    [user, sessionNotice, clearNotice, login, register, logout, updateUserProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
