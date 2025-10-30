import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { isTokenExpired, clearAuthStorage } from '@/lib/utils/tokenUtils';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

// Create axios instance
const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Flag to prevent multiple refresh token requests
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: any) => void;
  reject: (reason?: any) => void;
}> = [];

// Process queued requests after token refresh
const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Clear authentication and redirect to login
const clearAuthAndRedirect = () => {
  if (typeof window !== 'undefined') {
    clearAuthStorage();

    // Prevent redirect loop - only redirect if not already on login page
    if (!window.location.pathname.includes('/login')) {
      window.location.href = '/login';
    }
  }
};

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (typeof window !== 'undefined') {
      // Skip token check for auth endpoints and refresh endpoint
      const isAuthEndpoint = config.url?.includes('/auth/login') ||
                            config.url?.includes('/auth/register') ||
                            config.url?.includes('/auth/refresh');

      if (!isAuthEndpoint) {
        const token = localStorage.getItem('access_token');

        // Add token to headers if exists
        if (token && config.headers) {
          config.headers.Authorization = `Bearer ${token}`;
        }

        // Note: We don't reject here even if token is missing or expired
        // The response interceptor will handle 401 errors and token refresh
        // This prevents blocking valid requests during page load
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors and refresh token
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // Handle 401 Unauthorized - Token expired or invalid
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      // Skip refresh for auth endpoints
      const isAuthEndpoint = originalRequest.url?.includes('/auth/login') ||
                            originalRequest.url?.includes('/auth/register') ||
                            originalRequest.url?.includes('/auth/refresh-token');

      if (isAuthEndpoint) {
        // Don't try to refresh for auth endpoints, just pass through error
        return Promise.reject(error);
      }

      // If already refreshing, queue this request
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            return apiClient(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      // Mark that we're attempting to refresh
      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = localStorage.getItem('refresh_token');

      // No refresh token available - this is a real auth error, redirect
      if (!refreshToken) {
        console.log('[Auth] No refresh token available - logging out');
        isRefreshing = false;
        clearAuthAndRedirect();
        return Promise.reject(error);
      }

      // Check if refresh token is expired - this is a real auth error, redirect
      if (isTokenExpired(refreshToken)) {
        console.log('[Auth] Refresh token expired - logging out');
        isRefreshing = false;
        clearAuthAndRedirect();
        return Promise.reject(new Error('Refresh token expired'));
      }

      try {
        console.log('[Auth] Attempting to refresh access token...');

        // Try to refresh the access token
        const response = await axios.post(
          `${API_URL}/auth/refresh-token`,
          { refresh_token: refreshToken },
          {
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${refreshToken}`
            },
          }
        );

        const { access_token } = response.data.data;

        console.log('[Auth] Access token refreshed successfully');

        // Update token in localStorage
        localStorage.setItem('access_token', access_token);

        // Update Authorization header for original request
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${access_token}`;
        }

        // Process all queued requests with new token
        processQueue(null, access_token);

        isRefreshing = false;

        // Retry the original request with new token
        return apiClient(originalRequest);
      } catch (refreshError: any) {
        // Refresh failed - this is a real auth error, redirect
        console.error('[Auth] Token refresh failed:', refreshError.message);
        processQueue(refreshError, null);
        isRefreshing = false;
        // clearAuthAndRedirect();
        return Promise.reject(refreshError);
      }
    }

    // Handle 403 Forbidden - User doesn't have permission (DON'T redirect, just show error)
    if (error.response?.status === 403) {
      console.error('[Auth] Access forbidden - insufficient permissions');
      // DON'T redirect, let the component handle this error
    }

    // For all other errors (404, 500, etc.), DON'T redirect
    // Just pass through the error and let the component display it
    return Promise.reject(error);
  }
);

export default apiClient;
