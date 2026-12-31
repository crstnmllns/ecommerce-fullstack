import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import api from '../services/api';

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(() => Boolean(localStorage.getItem('token')));
  const [authError, setAuthError] = useState(null);
  const [sessionAttempt, setSessionAttempt] = useState(0);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      localStorage.removeItem('token');
      delete api.defaults.headers.common.Authorization;
      setAuthError(null);
      setIsLoading(false);
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      delete api.defaults.headers.common.Authorization;
      setAuthError(null);
      setIsLoading(false);
      return undefined;
    }

    api.defaults.headers.common.Authorization = `Bearer ${token}`;
    setAuthError(null);
    setIsLoading(true);
    let active = true;
    const isCurrentSession = () => active && localStorage.getItem('token') === token;

    api.get('/auth/me')
      .then(({ data }) => {
        if (isCurrentSession()) setUser(data.user);
      })
      .catch((error) => {
        if (!isCurrentSession()) return;

        setUser(null);
        if (error.response?.status === 401) {
          localStorage.removeItem('token');
          delete api.defaults.headers.common.Authorization;
          setAuthError(null);
          setIsLoading(false);
          return;
        }

        console.error('No se pudo verificar la sesión:', error);
        setAuthError('No se pudo verificar la sesión. Comprueba tu conexión e inténtalo de nuevo.');
      })
      .finally(() => {
        if (isCurrentSession()) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [sessionAttempt]);

  const retryAuth = useCallback(() => setSessionAttempt((attempt) => attempt + 1), []);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('token', data.token);
    api.defaults.headers.common.Authorization = `Bearer ${data.token}`;
    setAuthError(null);
    setUser(data.user);
    setIsLoading(false);
  }, []);

  const loginWithGoogle = useCallback(async (credential) => {
    const { data } = await api.post('/auth/google', { credential });
    localStorage.setItem('token', data.token);
    api.defaults.headers.common.Authorization = `Bearer ${data.token}`;
    setAuthError(null);
    setUser(data.user);
    setIsLoading(false);
    return data.user;
  }, []);

  const signup = useCallback(async (name, email, password) => {
    await api.post('/auth/signup', { name, email, password });
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem('token');
    delete api.defaults.headers.common.Authorization;
    setAuthError(null);
    setIsLoading(false);
  }, []);

  const updateProfile = useCallback(async (name) => {
    const { data } = await api.patch('/auth/profile', { name });
    setUser(data.user);
    return data.user;
  }, []);

  const changePassword = useCallback(async (currentPassword, newPassword) => {
    const { data } = await api.post('/auth/change-password', { currentPassword, newPassword });
    localStorage.setItem('token', data.token);
    api.defaults.headers.common.Authorization = `Bearer ${data.token}`;
    setUser(data.user);
    return data;
  }, []);

  const value = useMemo(() => ({
    user,
    login,
    loginWithGoogle,
    signup,
    logout,
    updateProfile,
    changePassword,
    retryAuth,
    isLoading,
    authError
  }), [user, login, loginWithGoogle, signup, logout, updateProfile, changePassword, retryAuth, isLoading, authError]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}