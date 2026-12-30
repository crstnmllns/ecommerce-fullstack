import { createContext, useState, useEffect } from 'react';
import api from '../services/api';

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(() => Boolean(localStorage.getItem('token')));
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      delete api.defaults.headers.common.Authorization;
      setIsLoading(false);
      return undefined;
    }

    api.defaults.headers.common.Authorization = `Bearer ${token}`;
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
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('token', data.token);
    api.defaults.headers.common.Authorization = `Bearer ${data.token}`;
    setAuthError(null);
    setUser(data.user);
    setIsLoading(false);
  };

  const signup = async (name, email, password) => {
    await api.post('/auth/signup', { name, email, password });
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('token');
    delete api.defaults.headers.common.Authorization;
    setAuthError(null);
    setIsLoading(false);
  };

  return (
    <AuthContext.Provider value={{ user, login, signup, logout, isLoading, authError }}>
      {children}
    </AuthContext.Provider>
  );
}