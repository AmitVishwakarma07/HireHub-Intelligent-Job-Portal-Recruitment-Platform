import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('hirehub_token')));

  const logout = useCallback(() => {
    localStorage.removeItem('hirehub_token');
    setUser(null);
  }, []);

  useEffect(() => {
    if (!localStorage.getItem('hirehub_token')) return;
    api.get('/auth/me').then(({ data }) => setUser(data.user)).catch(logout).finally(() => setLoading(false));
  }, [logout]);

  const login = async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    localStorage.setItem('hirehub_token', data.token);
    setUser(data.user);
    return data.user;
  };
  const register = async (details) => {
    const { data } = await api.post('/auth/register', details);
    localStorage.setItem('hirehub_token', data.token);
    setUser(data.user);
    return data.user;
  };
  const value = useMemo(() => ({ user, loading, login, register, logout, setUser }), [user, loading, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
