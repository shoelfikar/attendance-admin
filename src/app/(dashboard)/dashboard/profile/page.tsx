'use client';

import { useState, useEffect } from 'react';
import { profileApi, UpdateProfileRequest, UpdatePasswordRequest } from '@/lib/api/profile';
import { User } from '@/types';
import { useAuthStore } from '@/store/authStore';

export default function ProfilePage() {
  const { updateUser, user: authUser } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [user, setUserData] = useState<User | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Profile form state
  const [profileData, setProfileData] = useState({
    email: '',
    full_name: '',
    phone: '',
  });

  // Password form state
  const [passwordData, setPasswordData] = useState({
    old_password: '',
    new_password: '',
    confirm_password: '',
  });

  // Loading states
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // Error states
  const [profileError, setProfileError] = useState<{
    general?: string;
    email?: string;
    full_name?: string;
    phone?: string;
  }>({});

  const [passwordError, setPasswordError] = useState<{
    general?: string;
    old_password?: string;
    new_password?: string;
    confirm_password?: string;
  }>({});

  // Success messages
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  useEffect(() => {
    // Initialize with data from authStore first
    if (authUser) {
      console.log('[Profile] Initializing with authStore data:', authUser);
      setUserData(authUser);
      setProfileData({
        email: authUser.email,
        full_name: authUser.full_name,
        phone: authUser.phone || '',
      });
    }

    // Then try to fetch fresh data from API
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      setIsLoading(true);
      setLoadError(null);

      console.log('[Profile] Fetching fresh profile data from API...');
      const data = await profileApi.getProfile();
      console.log('[Profile] Profile loaded successfully:', data);

      setUserData(data);
      setProfileData({
        email: data.email,
        full_name: data.full_name,
        phone: data.phone || '',
      });
    } catch (err: any) {
      console.error('[Profile] Error loading profile from API:', err);
      console.error('[Profile] Error response:', err.response);
      console.error('[Profile] Error status:', err.response?.status);

      // Show error but keep using authStore data
      const errorMessage = err.response?.data?.message || err.message || 'Failed to load fresh profile data';
      setLoadError(`Could not fetch latest data: ${errorMessage}`);

      // If we don't have any user data at all (not even from authStore), show critical error
      if (!authUser && !user) {
        setLoadError('Unable to load profile. Please try refreshing the page.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError({});
    setProfileSuccess(null);
    setIsUpdatingProfile(true);

    try {
      const updatedUser = await profileApi.updateProfile(profileData as UpdateProfileRequest);
      setUserData(updatedUser);

      // Update auth store
      updateUser(updatedUser);

      setProfileSuccess('Profile updated successfully');

      // Clear success message after 3 seconds
      setTimeout(() => setProfileSuccess(null), 3000);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to update profile';
      setProfileError({ general: errorMessage });

      // Parse field-specific errors
      if (errorMessage.toLowerCase().includes('email')) {
        setProfileError((prev) => ({ ...prev, email: errorMessage }));
      }
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError({});
    setPasswordSuccess(null);

    // Client-side validation
    if (passwordData.new_password !== passwordData.confirm_password) {
      setPasswordError({
        confirm_password: 'Passwords do not match',
      });
      return;
    }

    if (passwordData.new_password.length < 6) {
      setPasswordError({
        new_password: 'Password must be at least 6 characters',
      });
      return;
    }

    setIsUpdatingPassword(true);

    try {
      await profileApi.updatePassword({
        old_password: passwordData.old_password,
        new_password: passwordData.new_password,
      });

      // Clear password fields
      setPasswordData({
        old_password: '',
        new_password: '',
        confirm_password: '',
      });

      setPasswordSuccess('Password updated successfully');

      // Clear success message after 3 seconds
      setTimeout(() => setPasswordSuccess(null), 3000);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to update password';
      setPasswordError({ general: errorMessage });

      // Parse field-specific errors
      if (errorMessage.toLowerCase().includes('old password')) {
        setPasswordError((prev) => ({ ...prev, old_password: errorMessage }));
      }
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  // Only show loading spinner if we don't have any data yet
  if (isLoading && !user && !authUser) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // If we have no data at all (not from API, not from authStore), show critical error
  if (!user && !authUser) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Profile Settings</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage your account settings and preferences
          </p>
        </div>
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg">
          <div className="flex items-start">
            <svg className="h-5 w-5 text-red-400 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <div>
              <p className="font-semibold">Unable to load profile</p>
              <p className="mt-1 text-sm">{loadError || 'No profile data available'}</p>
            </div>
          </div>
          <button
            onClick={loadProfile}
            className="mt-3 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Profile Settings</h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage your account settings and preferences
        </p>
      </div>

      {/* API Error Warning (if any) - but still show the form */}
      {loadError && (
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg">
          <div className="flex items-start justify-between">
            <div className="flex items-start">
              <svg className="h-5 w-5 text-yellow-400 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <div>
                <p className="font-semibold text-sm">Warning: Using cached data</p>
                <p className="mt-1 text-sm">{loadError}</p>
              </div>
            </div>
            <button
              onClick={() => {
                setLoadError(null);
                loadProfile();
              }}
              className="ml-4 px-3 py-1 bg-yellow-600 text-white rounded hover:bg-yellow-700 text-sm"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Loading Indicator (if fetching but we have data to show) */}
      {isLoading && (user || authUser) && (
        <div className="bg-blue-50 border border-blue-200 text-blue-800 px-4 py-3 rounded-lg">
          <div className="flex items-center">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
            <p className="text-sm">Fetching latest profile data...</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Information Card */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Profile Information</h2>

          {/* Success Message */}
          {profileSuccess && (
            <div className="mb-4 bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg text-sm">
              <div className="flex items-center">
                <svg className="h-5 w-5 text-green-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span>{profileSuccess}</span>
              </div>
            </div>
          )}

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            {/* General Error */}
            {profileError.general && (
              <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-sm">
                <div className="flex items-start">
                  <svg className="h-5 w-5 text-red-400 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                  <span>{profileError.general}</span>
                </div>
              </div>
            )}

            {/* Full Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={profileData.full_name}
                onChange={(e) => setProfileData({ ...profileData, full_name: e.target.value })}
                className={`w-full px-3 py-2 border rounded-lg text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  profileError.full_name ? 'border-red-300 bg-red-50' : 'border-gray-300'
                }`}
              />
              {profileError.full_name && (
                <p className="mt-1 text-sm text-red-600">{profileError.full_name}</p>
              )}
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email *
              </label>
              <input
                type="email"
                required
                value={profileData.email}
                onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                className={`w-full px-3 py-2 border rounded-lg text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  profileError.email ? 'border-red-300 bg-red-50' : 'border-gray-300'
                }`}
              />
              {profileError.email && (
                <p className="mt-1 text-sm text-red-600">{profileError.email}</p>
              )}
            </div>

            {/* Phone */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone
              </label>
              <input
                type="tel"
                value={profileData.phone}
                onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                className={`w-full px-3 py-2 border rounded-lg text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  profileError.phone ? 'border-red-300 bg-red-50' : 'border-gray-300'
                }`}
              />
              {profileError.phone && (
                <p className="mt-1 text-sm text-red-600">{profileError.phone}</p>
              )}
            </div>

            {/* Role (Read-only) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Role
              </label>
              <input
                type="text"
                disabled
                value={user?.role.toUpperCase() || ''}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed"
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isUpdatingProfile}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors"
            >
              {isUpdatingProfile ? 'Updating...' : 'Update Profile'}
            </button>
          </form>
        </div>

        {/* Change Password Card */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Change Password</h2>

          {/* Success Message */}
          {passwordSuccess && (
            <div className="mb-4 bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg text-sm">
              <div className="flex items-center">
                <svg className="h-5 w-5 text-green-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span>{passwordSuccess}</span>
              </div>
            </div>
          )}

          <form onSubmit={handleUpdatePassword} className="space-y-4">
            {/* General Error */}
            {passwordError.general && (
              <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-sm">
                <div className="flex items-start">
                  <svg className="h-5 w-5 text-red-400 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                  <span>{passwordError.general}</span>
                </div>
              </div>
            )}

            {/* Old Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Current Password *
              </label>
              <input
                type="password"
                required
                value={passwordData.old_password}
                onChange={(e) => setPasswordData({ ...passwordData, old_password: e.target.value })}
                className={`w-full px-3 py-2 border rounded-lg text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  passwordError.old_password ? 'border-red-300 bg-red-50' : 'border-gray-300'
                }`}
              />
              {passwordError.old_password && (
                <p className="mt-1 text-sm text-red-600">{passwordError.old_password}</p>
              )}
            </div>

            {/* New Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                New Password *
              </label>
              <input
                type="password"
                required
                value={passwordData.new_password}
                onChange={(e) => setPasswordData({ ...passwordData, new_password: e.target.value })}
                className={`w-full px-3 py-2 border rounded-lg text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  passwordError.new_password ? 'border-red-300 bg-red-50' : 'border-gray-300'
                }`}
              />
              {passwordError.new_password && (
                <p className="mt-1 text-sm text-red-600">{passwordError.new_password}</p>
              )}
              <p className="mt-1 text-xs text-gray-500">Minimum 6 characters</p>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Confirm New Password *
              </label>
              <input
                type="password"
                required
                value={passwordData.confirm_password}
                onChange={(e) => setPasswordData({ ...passwordData, confirm_password: e.target.value })}
                className={`w-full px-3 py-2 border rounded-lg text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  passwordError.confirm_password ? 'border-red-300 bg-red-50' : 'border-gray-300'
                }`}
              />
              {passwordError.confirm_password && (
                <p className="mt-1 text-sm text-red-600">{passwordError.confirm_password}</p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isUpdatingPassword}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors"
            >
              {isUpdatingPassword ? 'Updating...' : 'Change Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
