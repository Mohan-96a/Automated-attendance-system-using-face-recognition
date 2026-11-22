import React, { createContext, useContext, useState, useEffect } from 'react';
import { api, getCurrentUserStored, setCurrentUserStored, removeAuthToken, removeCurrentUserStored } from '../services/api';

const AuthContext = createContext(null);

export const DEMO_CREDENTIALS = {
  admin: { email: 'admin@smartattend.ai', password: 'admin123', label: 'Admin' },
  faculty: { email: 'faculty@smartattend.ai', password: 'faculty123', label: 'Faculty' },
  student: { email: 'student@smartattend.ai', password: 'student123', label: 'Student' },
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(getCurrentUserStored());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
    };
    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.login(email, password);
      setUser(data);
      return data;
    } catch (err) {
      setError(err.message || 'Login failed');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (roleKey) => {
    const creds = DEMO_CREDENTIALS[roleKey];
    if (creds) {
      return await login(creds.email, creds.password);
    }
  };

  const logout = () => {
    api.logout();
    setUser(null);
  };

  const role = user?.role?.toLowerCase() || null;

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        loading,
        error,
        login,
        quickLogin,
        logout,
        isAuthenticated: !!user,
        isAdmin: role === 'admin',
        isFaculty: role === 'faculty',
        isStudent: role === 'student',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
