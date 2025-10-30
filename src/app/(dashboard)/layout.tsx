'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { isTokenExpired } from '@/lib/utils/tokenUtils';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { isAuthenticated, loadUserFromStorage, logout } = useAuthStore();
  const [isValidating, setIsValidating] = useState(true);

  useEffect(() => {
    // Validate authentication on mount
    const validateAuth = () => {
      // Check if we're in the browser
      if (typeof window === 'undefined') {
        return;
      }

      // Quick check: use hasValidAuth utility
      const accessToken = localStorage.getItem('access_token');
      const refreshToken = localStorage.getItem('refresh_token');
      const user = localStorage.getItem('user');

      // If no access token, redirect to login immediately
      if (!accessToken) {
        console.log('[Auth] No access token found - redirecting to login');
        logout();
        router.replace('/login');
        return;
      }

      // Check if access token is expired
      if (isTokenExpired(accessToken)) {
        console.log('[Auth] Access token expired');

        // Check if refresh token exists and is valid
        if (!refreshToken || isTokenExpired(refreshToken)) {
          console.log('[Auth] Refresh token missing or expired - redirecting to login');
          logout();
          router.replace('/login');
          return;
        }

        // Refresh token is valid, axios interceptor will handle refresh
        console.log('[Auth] Refresh token valid - will auto-refresh on next request');
      }

      // Check if user data exists
      if (!user) {
        console.log('[Auth] No user data found - redirecting to login');
        logout();
        router.replace('/login');
        return;
      }

      // Try to parse and validate user data
      try {
        const userData = JSON.parse(user);

        // Verify user is admin
        if (userData.role !== 'admin') {
          console.log('[Auth] User is not admin - redirecting to login');
          logout();
          router.replace('/login');
          return;
        }

        // Verify required user fields
        if (!userData.email || !userData.id) {
          console.log('[Auth] Invalid user data - missing required fields');
          logout();
          router.replace('/login');
          return;
        }
      } catch (error) {
        console.log('[Auth] Invalid user data - parse error:', error);
        logout();
        router.replace('/login');
        return;
      }

      // All checks passed, load user from storage
      console.log('[Auth] All validation checks passed');
      loadUserFromStorage();
      setIsValidating(false);
    };

    validateAuth();

    // Set up periodic token validation (every 5 minutes)
    const validationInterval = setInterval(() => {
      const refreshToken = localStorage.getItem('refresh_token');
      if (!refreshToken || isTokenExpired(refreshToken)) {
        console.log('[Auth] Periodic check: Refresh token expired - logging out');
        logout();
        router.replace('/login');
      }
    }, 5 * 60 * 1000); // 5 minutes

    return () => clearInterval(validationInterval);
  }, [router, loadUserFromStorage, logout]);

  // Re-validate when authentication state changes
  useEffect(() => {
    if (!isValidating && !isAuthenticated) {
      console.log('Authentication lost - redirecting to login');
      router.replace('/login');
    }
  }, [isAuthenticated, isValidating, router]);

  // Show loading spinner while validating
  if (isValidating || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Validating authentication...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <Header />

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-7xl mx-auto px-6 py-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
