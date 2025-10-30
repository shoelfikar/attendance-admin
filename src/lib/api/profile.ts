import apiClient from './client';
import { User } from '@/types';

export interface UpdateProfileRequest {
  email: string;
  full_name: string;
  phone: string;
}

export interface UpdatePasswordRequest {
  old_password: string;
  new_password: string;
}

export const profileApi = {
  // Get current user profile
  getProfile: async (): Promise<User> => {
    const response = await apiClient.get('/admin/profile');
    console.log(response)
    return response.data.data;
  },

  // Update profile
  updateProfile: async (data: UpdateProfileRequest): Promise<User> => {
    const response = await apiClient.put('/admin/profile', data);
    return response.data.data;
  },

  // Update password
  updatePassword: async (data: UpdatePasswordRequest): Promise<void> => {
    await apiClient.put('/admin/profile/password', data);
  },
};
