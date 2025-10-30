import apiClient from './client';
import { ApiResponse, Attendance } from '@/types';

export interface AttendanceFilters {
  user_id?: number;
  location_id?: number;
  date?: string;
  status?: 'present' | 'late' | 'absent';
}

export const attendancesApi = {
  // Get all attendances with optional filters
  getAll: async (filters?: AttendanceFilters): Promise<Attendance[]> => {
    const params = new URLSearchParams();
    if (filters?.user_id) params.append('user_id', filters.user_id.toString());
    if (filters?.location_id) params.append('location_id', filters.location_id.toString());
    if (filters?.date) params.append('date', filters.date);
    if (filters?.status) params.append('status', filters.status);

    const response = await apiClient.get<ApiResponse<Attendance[]>>(
      `/admin/attendances${params.toString() ? `?${params.toString()}` : ''}`
    );
    return response.data.data || [];
  },

  // Get attendance by ID
  getById: async (id: number): Promise<Attendance> => {
    const response = await apiClient.get<ApiResponse<Attendance>>(
      `/admin/attendances/${id}`
    );
    return response.data.data!;
  },

  // Get today's attendances
  getToday: async (): Promise<Attendance[]> => {
    const today = new Date().toISOString().split('T')[0];
    return attendancesApi.getAll({ date: today });
  },

  // Delete attendance (admin only)
  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/admin/attendances/${id}`);
  },
};
