import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../services/api';
const Ctx = createContext();
export const useAuth = () => useContext(Ctx);
export function AuthProvider({ children }) {
  const [state, setState] = useState({ user: null, profile: null, college: null });
  const [loading, setLoading] = useState(!!localStorage.getItem('c1_token'));
  const refresh = useCallback(async () => {
    try { const { data } = await api.get('/auth/me'); setState(data); }
    catch { localStorage.removeItem('c1_token'); setState({ user: null }); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { if (localStorage.getItem('c1_token')) refresh(); }, [refresh]);
  const loginWith = async (token) => { localStorage.setItem('c1_token', token); await refresh(); };
  const logout = () => { localStorage.removeItem('c1_token'); setState({ user: null }); window.location.href = '/'; };
  return <Ctx.Provider value={{ ...state, loading, loginWith, logout, refresh }}>{children}</Ctx.Provider>;
}
