/**
 * Token utility functions for authentication
 */

/**
 * Check if a JWT token is expired
 * @param token - JWT token string
 * @returns true if token is expired or invalid, false otherwise
 */
export const isTokenExpired = (token: string): boolean => {
  try {
    // JWT format: header.payload.signature
    const payload = JSON.parse(atob(token.split('.')[1]));
    const expirationTime = payload.exp * 1000; // Convert to milliseconds
    const currentTime = Date.now();

    // Token expired if current time is past expiration time
    return currentTime >= expirationTime;
  } catch (error) {
    // If we can't parse the token, consider it expired/invalid
    console.error('Error parsing token:', error);
    return true;
  }
};

/**
 * Get token expiration time
 * @param token - JWT token string
 * @returns expiration timestamp in milliseconds, or null if invalid
 */
export const getTokenExpiration = (token: string): number | null => {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.exp * 1000; // Convert to milliseconds
  } catch (error) {
    console.error('Error parsing token:', error);
    return null;
  }
};

/**
 * Get token payload
 * @param token - JWT token string
 * @returns token payload object, or null if invalid
 */
export const getTokenPayload = (token: string): any | null => {
  try {
    return JSON.parse(atob(token.split('.')[1]));
  } catch (error) {
    console.error('Error parsing token:', error);
    return null;
  }
};

/**
 * Check if user has valid authentication tokens
 * @returns true if both access and refresh tokens are valid
 */
export const hasValidAuth = (): boolean => {
  if (typeof window === 'undefined') {
    return false;
  }

  const accessToken = localStorage.getItem('access_token');
  const refreshToken = localStorage.getItem('refresh_token');
  const user = localStorage.getItem('user');

  // All three must exist
  if (!accessToken || !refreshToken || !user) {
    return false;
  }

  // Check if refresh token is valid (we allow expired access token)
  if (isTokenExpired(refreshToken)) {
    return false;
  }

  // Validate user data
  try {
    const userData = JSON.parse(user);
    if (!userData.role || !userData.email) {
      return false;
    }
  } catch (error) {
    return false;
  }

  return true;
};

/**
 * Clear all authentication data from localStorage
 */
export const clearAuthStorage = (): void => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
  }
};

/**
 * Get time until token expires in milliseconds
 * @param token - JWT token string
 * @returns milliseconds until expiration, or 0 if expired/invalid
 */
export const getTimeUntilExpiration = (token: string): number => {
  const expiration = getTokenExpiration(token);
  if (!expiration) {
    return 0;
  }

  const timeUntilExpiration = expiration - Date.now();
  return timeUntilExpiration > 0 ? timeUntilExpiration : 0;
};

/**
 * Format time until expiration in human-readable format
 * @param token - JWT token string
 * @returns formatted string like "5m 30s" or "expired"
 */
export const formatTimeUntilExpiration = (token: string): string => {
  const milliseconds = getTimeUntilExpiration(token);

  if (milliseconds === 0) {
    return 'expired';
  }

  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) {
    return `${days}d ${hours % 24}h`;
  } else if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  } else {
    return `${seconds}s`;
  }
};
