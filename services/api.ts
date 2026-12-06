import axios, { InternalAxiosRequestConfig } from 'axios';
import { store } from '../store';
import { logout } from '../store/slices/authSlice';

function apiBaseURL(): string | undefined {
  const configured = process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_BASE_URL;
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host !== 'localhost' && host !== '127.0.0.1') {
      return '/api';
    }
  }
  return configured;
}

const api = axios.create({
  baseURL: apiBaseURL(),
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
  withCredentials: true,
});

// request interceptor
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    config.baseURL = apiBaseURL();
    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => Promise.reject(error)
);

interface FailedRequest {
  resolve: (token: string | null) => void;
  reject: (error: unknown) => void;
}

// Queue to hold requests that failed with 401 while refreshing token
let isRefreshing = false;
let failedQueue: FailedRequest[] = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// response interceptor
api.interceptors.response.use(
  (response) => {
    if (
      response.data &&
      typeof response.data === 'object' &&
      'success' in response.data &&
      'data' in response.data
    ) {
      if ('meta' in response.data) {
        response.data = {
          data: response.data.data,
          meta: response.data.meta,
        };
      } else {
        response.data = response.data.data;
      }
    }
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    // Avoid infinite loop if the refresh endpoint itself fails
    if (
      originalRequest.url?.includes('/auth/refresh') ||
      originalRequest.url?.includes('/auth/login') ||
      originalRequest.url?.includes('/auth/register')
    ) {
      if (originalRequest.url?.includes('/auth/refresh')) {
        store.dispatch(logout());
      }
      return Promise.reject(error);
    }

    if (error.response && error.response.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(() => api(originalRequest))
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        await axios.post(`${apiBaseURL()}/auth/refresh`, {}, { withCredentials: true });

        processQueue(null, null);
        isRefreshing = false;

        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        store.dispatch(logout());
        isRefreshing = false;
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export function getErrorMessage(error: unknown): string {
  if (!error) return 'An unexpected error occurred';

  const errObj = error as {
    response?: {
      data?:
        | {
            message?: unknown;
            errors?: string[] | null;
            reason?: unknown;
            error?: unknown;
          }
        | string;
    };
    message?: string;
  };

  if (errObj.response?.data) {
    const data = errObj.response.data;
    if (typeof data === 'string') return data;
    if (data && typeof data === 'object') {
      if (data.errors && Array.isArray(data.errors)) {
        return data.errors.join(', ');
      }
      const msg = data.message || data.reason || data.error;
      if (msg) {
        if (Array.isArray(msg)) return msg.join(', ');
        return String(msg);
      }
    }
  }

  if (errObj.message) return errObj.message;
  if (typeof error === 'string') return error;

  return 'An unexpected error occurred';
}

export default api;
