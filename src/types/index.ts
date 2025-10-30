// User types
export interface User {
  id: number;
  email: string;
  full_name: string;
  phone: string;
  role: 'admin' | 'user';
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuthResponse {
  user: User;
  access_token: string;
  refresh_token: string;
}

// Location types
export interface AttendanceLocation {
  id: number;
  name: string;
  description: string;
  latitude: number;
  longitude: number;
  radius: number;
  is_active: boolean;
  created_by?: number;
  created_at: string;
  updated_at: string;
}

// Attendance types
export type AttendanceStatus = 'present' | 'late' | 'half_day';

export interface Attendance {
  id: number;
  user_id: number;
  location_id: number;
  check_in_time: string;
  check_out_time?: string;
  check_in_latitude: number;
  check_in_longitude: number;
  check_out_latitude?: number;
  check_out_longitude?: number;
  distance_from_location: number;
  status: AttendanceStatus;
  notes: string;
  photo_url: string;
  work_duration?: string;
  work_status: string;
  user?: User;
  location?: AttendanceLocation;
  created_at: string;
  updated_at: string;
}

// Schedule types
export interface WorkSchedule {
  id: number;
  name: string;
  check_in_start: string;
  check_in_end: string;
  check_out_start: string;
  work_days: number[];
  created_at: string;
  updated_at: string;
}

export interface UserSchedule {
  id: number;
  user_id: number;
  schedule_id: number;
  location_id: number;
  effective_from: string;
  effective_to?: string;
  user?: User;
  schedule?: WorkSchedule;
  location?: AttendanceLocation;
  created_at: string;
}

// API Response types
export interface ApiResponse<T> {
  status: 'success' | 'error';
  message?: string;
  data?: T;
  error?: any;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  total_page: number;
}

// Dashboard Stats
export interface DashboardStats {
  total_users: number;
  present_today: number;
  late_today: number;
  absent_today: number;
  total_locations: number;
}
