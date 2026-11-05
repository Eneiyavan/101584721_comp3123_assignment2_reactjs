import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';
const AuthContext = createContext(null);
export function AuthProvider({ children }) { const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem('user')); } catch { return null; } });
  const logout = () => { localStorage.removeItem('token'); localStorage.removeItem('user'); setUser(null); };
  useEffect(() => { const expired = () => logout(); window.addEventListener('session-expired', expired); return () => window.removeEventListener('session-expired', expired); }, []);
  const login = async (values) => { const { data } = await api.post('/user/login', values); localStorage.setItem('token', data.token); localStorage.setItem('user', JSON.stringify(data.user)); setUser(data.user); };
  const signup = async (values) => api.post('/user/signup', values);
  return <AuthContext.Provider value={{ user, login, signup, logout, authenticated: Boolean(localStorage.getItem('token')) }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
