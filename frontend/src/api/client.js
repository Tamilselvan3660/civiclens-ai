import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('civiclens_token') || sessionStorage.getItem('civiclens_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      const path = window.location.pathname;
      const isAuthPage = ['/login', '/register', '/verify-otp', '/forgot-password', '/', '/track', '/about'].includes(path);
      if (!isAuthPage) {
        localStorage.removeItem('civiclens_token');
        sessionStorage.removeItem('civiclens_token');
        localStorage.removeItem('civiclens_user');
        sessionStorage.removeItem('civiclens_user');
      }
    }
    return Promise.reject(error);
  }
);

export function getApiError(err, fallback = 'Something went wrong. Please try again.') {
  return err?.response?.data?.message || err?.message || fallback;
}

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('blob:')) {
    return url;
  }
  const backendOrigin = import.meta.env.VITE_BACKEND_ORIGIN || '';
  return backendOrigin ? `${backendOrigin}${url}` : url;
}

export default api;

