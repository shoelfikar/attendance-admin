import apiClient from './client';
import { ApiResponse, User } from '@/types';

export interface CreateUserRequest {
  email: string;
  password: string;
  full_name: string;
  phone: string;
  role: 'admin' | 'user';
}

export interface UpdateUserRequest {
  email?: string;
  full_name?: string;
  phone?: string;
  role?: 'admin' | 'user';
  is_active?: boolean;
}

export interface ChangePasswordRequest {
  new_password: string;
}

export const usersApi = {
  // Get all users
  getAll: async (): Promise<User[]> => {
    const response = await apiClient.get<ApiResponse<User[]>>('/admin/users');
    return response.data.data || [];
  },

  // Get user by ID
  getById: async (id: number): Promise<User> => {
    const response = await apiClient.get<ApiResponse<User>>(`/admin/users/${id}`);
    return response.data.data!;
  },

  // Create user
  create: async (data: CreateUserRequest): Promise<User> => {
    const response = await apiClient.post<ApiResponse<User>>('/admin/users', data);
    return response.data.data!;
  },

  // Update user
  update: async (id: number, data: UpdateUserRequest): Promise<User> => {
    const response = await apiClient.put<ApiResponse<User>>(
      `/admin/users/${id}`,
      data
    );
    return response.data.data!;
  },

  // Delete user
  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/admin/users/${id}`);
  },

  // Change user password
  changePassword: async (id: number, data: ChangePasswordRequest): Promise<void> => {
    await apiClient.put(`/admin/users/${id}/password`, data);
  },

  // Toggle user active status
  toggleActive: async (id: number, isActive: boolean): Promise<User> => {
    return usersApi.update(id, { is_active: isActive });
  },
};
