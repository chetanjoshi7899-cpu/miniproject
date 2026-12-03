import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('civiclens_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshNotifications = useCallback(async () => {
    const token = localStorage.getItem('civiclens_token');
    if (!token) {
      setUnreadCount(0);
      return;
    }
    try {
      const { data } = await api.get('/notifications');
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Ignore notification fetch failures
    }
  }, []);

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem('civiclens_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      localStorage.setItem('civiclens_user', JSON.stringify(data.user));
      await refreshNotifications();
    } catch {
      localStorage.removeItem('civiclens_token');
      localStorage.removeItem('civiclens_user');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [refreshNotifications]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('civiclens_token', data.token);
    localStorage.setItem('civiclens_user', JSON.stringify(data.user));
    setUser(data.user);
    await refreshNotifications();
    return data.user;
  };

  const adminLogin = async (email, password) => {
    const { data } = await api.post('/auth/admin/login', { email, password });
    localStorage.setItem('civiclens_token', data.token);
    localStorage.setItem('civiclens_user', JSON.stringify(data.user));
    setUser(data.user);
    await refreshNotifications();
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('civiclens_token', data.token);
    localStorage.setItem('civiclens_user', JSON.stringify(data.user));
    setUser(data.user);
    setUnreadCount(0);
    return data.user;
  };

  const updateUserLocal = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('civiclens_user', JSON.stringify(updatedUser));
  };

  const logout = () => {
    localStorage.removeItem('civiclens_token');
    localStorage.removeItem('civiclens_user');
    setUser(null);
    setUnreadCount(0);
  };

  const getDashboardPath = (role = user?.role) => {
    if (role === 'admin') return '/admin';
    if (role === 'staff') return '/staff';
    return '/dashboard';
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        unreadCount,
        setUnreadCount,
        refreshNotifications,
        login,
        adminLogin,
        register,
        updateUserLocal,
        logout,
        getDashboardPath,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
