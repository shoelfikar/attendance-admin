import apiClient from './client';
import { ApiResponse } from '@/types';

export interface DailyReport {
  date: string;
  total_users: number;
  present: number;
  late: number;
  absent: number;
  attendance_rate: number;
}

export interface MonthlyReport {
  month: string;
  total_days: number;
  total_attendances: number;
  average_attendance_rate: number;
  present_count: number;
  late_count: number;
  absent_count: number;
}

export interface UserAttendanceReport {
  user_id: number;
  user_name: string;
  total_days: number;
  present_count: number;
  late_count: number;
  absent_count: number;
  attendance_rate: number;
}

export const reportsApi = {
  // Get daily report
  getDailyReport: async (date?: string): Promise<DailyReport> => {
    const dateParam = date || new Date().toISOString().split('T')[0];
    const response = await apiClient.get<ApiResponse<DailyReport>>(
      `/admin/reports/daily?date=${dateParam}`
    );
    return response.data.data!;
  },

  // Get monthly report
  getMonthlyReport: async (month?: string): Promise<MonthlyReport> => {
    const date = month || new Date().toISOString().slice(0, 7); // YYYY-MM format
    const response = await apiClient.get<ApiResponse<MonthlyReport>>(
      `/admin/reports/monthly?month=${date}`
    );
    return response.data.data!;
  },

  // Get user attendance report
  getUserReport: async (userId: number, startDate: string, endDate: string): Promise<UserAttendanceReport> => {
    const response = await apiClient.get<ApiResponse<UserAttendanceReport>>(
      `/admin/reports/user/${userId}?start_date=${startDate}&end_date=${endDate}`
    );
    return response.data.data!;
  },

  // Get attendance summary for date range
  getDateRangeReport: async (startDate: string, endDate: string): Promise<DailyReport[]> => {
    const response = await apiClient.get<ApiResponse<DailyReport[]>>(
      `/admin/reports/range?start_date=${startDate}&end_date=${endDate}`
    );
    return response.data.data || [];
  },
};
