import axios from 'axios';
export const api = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1' });
api.interceptors.request.use((config) => { const token = localStorage.getItem('token'); if (token) config.headers.Authorization = `Bearer ${token}`; return config; });
api.interceptors.response.use((r) => r, (error) => { if (error.response?.status === 401 && localStorage.getItem('token')) { localStorage.removeItem('token'); window.dispatchEvent(new Event('session-expired')); } return Promise.reject(error); });
export function messageOf(error) { const status = error.response?.status; if (!error.response) return 'Cannot reach the server. Check your connection and try again.'; if (status === 429) return 'Too many requests. Please wait a few minutes and try again.'; return error.response.data?.message || 'Something went wrong. Please try again.'; }
