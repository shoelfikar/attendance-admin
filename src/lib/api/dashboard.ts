import apiClient from './client';
import { ApiResponse, DashboardStats } from '@/types';

export const dashboardApi = {
  // Get dashboard statistics
  getStats: async (): Promise<DashboardStats> => {
    // Mock data for now - replace with real API call
    return {
      total_users: 125,
      present_today: 98,
      late_today: 12,
      absent_today: 15,
      total_locations: 8,
    };
  },
};
