import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

const TOKEN_KEY = 'jansahay_token';
const USER_KEY = 'jansahay_user';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
}

export function getStoredUser() {
  const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function persistAuthSession(userData, rememberMe = true) {
  clearAuthSession();
  const storage = rememberMe ? localStorage : sessionStorage;
  storage.setItem(TOKEN_KEY, userData.token);
  const { token: _token, ...profile } = userData;
  storage.setItem(USER_KEY, JSON.stringify(profile));
}

export function updateStoredUser(profile) {
  if (localStorage.getItem(TOKEN_KEY)) {
    localStorage.setItem(USER_KEY, JSON.stringify(profile));
  } else if (sessionStorage.getItem(TOKEN_KEY)) {
    sessionStorage.setItem(USER_KEY, JSON.stringify(profile));
  }
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
}

export function isTokenExpired(token) {
  if (!token) return true;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (!payload.exp) return false;
    return Date.now() >= payload.exp * 1000;
  } catch {
    return true;
  }
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token) {
      if (isTokenExpired(token)) {
        clearAuthSession();
        window.dispatchEvent(new CustomEvent('jansahay:auth-expired'));
        return Promise.reject(new axios.Cancel('Session expired. Please sign in again.'));
      }
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      const requestUrl = error.config?.url || '';
      const isAuthAttempt = requestUrl.includes('/api/auth/login') || requestUrl.includes('/api/auth/register');
      if (!isAuthAttempt) {
        clearAuthSession();
        window.dispatchEvent(new CustomEvent('jansahay:auth-expired'));
      }
    }
    return Promise.reject(error);
  }
);

export function extractApiError(error, fallbackMessage = 'Unable to complete request. Please try again.') {
  if (axios.isCancel(error)) {
    return error.message || 'Session expired. Please sign in again.';
  }
  const response = error?.response;
  const data = response?.data;
  if (data?.errors && Array.isArray(data.errors) && data.errors.length > 0) {
    return data.errors.map((e) => e.message).join(' ');
  }
  if (typeof data?.message === 'string' && data.message.trim()) {
    return data.message;
  }
  if (typeof data === 'string' && data.trim()) {
    return data.trim();
  }
  if (response?.status) {
    const serverHeader = response.headers?.server || '';
    if (response.status === 403 && serverHeader.toLowerCase().includes('airtunes')) {
      return 'Request returned 403 Forbidden from macOS AirPlay Receiver on port 5000 instead of the Express backend.';
    }
    return `Request failed with HTTP ${response.status}${response.statusText ? ` (${response.statusText})` : ''}.`;
  }
  if (error?.code === 'ECONNABORTED' || error?.message === 'Network Error') {
    return 'Cannot reach the JanSahayAI server. Verify the backend service is running.';
  }
  return fallbackMessage;
}

export default api;
