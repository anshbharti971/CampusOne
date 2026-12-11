import axios from 'axios';
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const FILE_BASE = API_URL.replace(/\/api\/?$/, '');
const api = axios.create({ baseURL: API_URL });
api.interceptors.request.use((c) => { const t = localStorage.getItem('c1_token'); if (t) c.headers.Authorization = `Bearer ${t}`; return c; });
api.interceptors.response.use((r) => r, (e) => {
  const url = e.config?.url || '';
  if (e.response?.status === 401 && localStorage.getItem('c1_token') && !url.includes('/auth/')) {
    localStorage.removeItem('c1_token'); window.location.href = '/';
  }
  e.friendly = e.response?.data?.message || e.message || 'Something went wrong';
  return Promise.reject(e);
});
export default api;
