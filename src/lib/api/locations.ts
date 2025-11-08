import apiClient from './client';
import { ApiResponse, AttendanceLocation } from '@/types';

export interface CreateLocationRequest {
  name: string;
  description: string;
  latitude: number;
  longitude: number;
  radius: number;
}

export const locationsApi = {
  // Get all locations
  getAll: async (): Promise<AttendanceLocation[]> => {
    const response = await apiClient.get<ApiResponse<AttendanceLocation[]>>(
      '/admin/locations'
    );
    const result = response.data.data;
    return Array.isArray(result) ? result : [];
  },

  // Get location by ID
  getById: async (id: number): Promise<AttendanceLocation> => {
    const response = await apiClient.get<ApiResponse<AttendanceLocation>>(
      `/admin/locations/${id}`
    );
    return response.data.data!;
  },

  // Create location
  create: async (data: CreateLocationRequest): Promise<AttendanceLocation> => {
    const response = await apiClient.post<ApiResponse<AttendanceLocation>>(
      '/admin/locations',
      data
    );
    return response.data.data!;
  },

  // Update location
  update: async (id: number, data: Partial<CreateLocationRequest>): Promise<AttendanceLocation> => {
    const response = await apiClient.put<ApiResponse<AttendanceLocation>>(
      `/admin/locations/${id}`,
      data
    );
    return response.data.data!;
  },

  // Delete location
  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/admin/locations/${id}`);
  },
};
