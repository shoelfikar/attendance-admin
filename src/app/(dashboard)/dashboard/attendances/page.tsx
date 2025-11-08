'use client';

import { useState, useEffect } from 'react';
import { attendancesApi, AttendanceFilters } from '@/lib/api/attendances';
import { locationsApi } from '@/lib/api/locations';
import { Attendance, AttendanceLocation, ApiResponse } from '@/types';
import apiClient from '@/lib/api/client';

export default function AttendancesPage() {
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [locations, setLocations] = useState<AttendanceLocation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rawResponse, setRawResponse] = useState<any>(null);
  const [showRawResponse, setShowRawResponse] = useState(false);

  // Filters
  const [filterDate, setFilterDate] = useState<string>('');
  const [filterLocation, setFilterLocation] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');

  // Load attendances and locations
  useEffect(() => {
    loadData();
    loadLocations();
  }, []);

  const loadData = async (filters?: AttendanceFilters) => {
    try {
      setIsLoading(true);
      setError(null);

      // Build query params
      const params = new URLSearchParams();
      if (filters?.user_id) params.append('user_id', filters.user_id.toString());
      if (filters?.location_id) params.append('location_id', filters.location_id.toString());
      if (filters?.date) params.append('date', filters.date);
      if (filters?.status) params.append('status', filters.status);

      // Include user and location data
      params.append('include', 'user,location');

      // Get raw response from API
      const response = await apiClient.get<ApiResponse<Attendance[]>>(
        `/admin/attendances${params.toString() ? `?${params.toString()}` : ''}`
      );

      // Store raw response for debugging
      setRawResponse(response.data);
      console.log('Raw API Response:', response.data);
      console.log('Response Type:', typeof response.data);
      console.log('Response Data:', response.data.data);
      console.log('Is Data Array?', Array.isArray(response.data.data));

      const data = response.data.data;
      setAttendances(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load attendances');
      setRawResponse(err.response?.data || null);
      setAttendances([]);
      console.error('Error loading attendances:', err);
      console.error('Error Response:', err.response?.data);
    } finally {
      setIsLoading(false);
    }
  };

  const loadLocations = async () => {
    try {
      const data = await locationsApi.getAll();
      setLocations(Array.isArray(data) ? data : []);
    } catch (err) {
      setLocations([]);
      console.error('Error loading locations:', err);
    }
  };

  const handleFilter = () => {
    const filters: AttendanceFilters = {};
    if (filterDate) filters.date = filterDate;
    if (filterLocation) filters.location_id = parseInt(filterLocation);
    if (filterStatus) filters.status = filterStatus as any;
    loadData(filters);
  };

  const handleClearFilter = () => {
    setFilterDate('');
    setFilterLocation('');
    setFilterStatus('');
    loadData();
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this attendance record?')) {
      return;
    }

    try {
      await attendancesApi.delete(id);
      loadData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to delete attendance');
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      present: 'bg-green-100 text-green-800',
      late: 'bg-yellow-100 text-yellow-800',
      absent: 'bg-red-100 text-red-800',
      half_day: 'bg-orange-100 text-orange-800',
    };

    return (
      <span
        className={`px-2 py-1 text-xs font-semibold rounded-full ${
          styles[status as keyof typeof styles] || 'bg-gray-100 text-gray-800'
        }`}
      >
        {status.replace('_', ' ').toUpperCase()}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Attendance Records</h1>
          <p className="mt-1 text-sm text-gray-500">
            Monitor and manage employee attendance
          </p>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => setShowRawResponse(!showRawResponse)}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm"
          >
            {showRawResponse ? 'Hide' : 'Show'} API Response
          </button>
          <div className="text-sm text-gray-500">
            Total Records: <span className="font-semibold text-gray-900">{attendances.length}</span>
          </div>
        </div>
      </div>

      {/* Raw API Response Display */}
      {showRawResponse && rawResponse && (
        <div className="bg-gray-900 rounded-lg shadow p-4">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-lg font-semibold text-white">Raw API Response</h2>
            <button
              onClick={() => {
                navigator.clipboard.writeText(JSON.stringify(rawResponse, null, 2));
                alert('Copied to clipboard!');
              }}
              className="px-3 py-1 bg-gray-700 text-white rounded hover:bg-gray-600 transition-colors text-sm"
            >
              Copy JSON
            </button>
          </div>
          <pre className="bg-gray-800 p-4 rounded overflow-x-auto text-sm text-green-400 max-h-96 overflow-y-auto">
            {JSON.stringify(rawResponse, null, 2)}
          </pre>
          <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <div className="bg-gray-800 p-3 rounded">
              <div className="text-gray-400">Status</div>
              <div className="text-white font-semibold">{rawResponse.status || 'N/A'}</div>
            </div>
            <div className="bg-gray-800 p-3 rounded">
              <div className="text-gray-400">Message</div>
              <div className="text-white font-semibold">{rawResponse.message || 'N/A'}</div>
            </div>
            <div className="bg-gray-800 p-3 rounded">
              <div className="text-gray-400">Data Type</div>
              <div className="text-white font-semibold">
                {rawResponse.data ? (Array.isArray(rawResponse.data) ? 'Array' : typeof rawResponse.data) : 'N/A'}
              </div>
            </div>
            <div className="bg-gray-800 p-3 rounded">
              <div className="text-gray-400">Data Length</div>
              <div className="text-white font-semibold">
                {Array.isArray(rawResponse.data) ? rawResponse.data.length : 'N/A'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Date
            </label>
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Location
            </label>
            <select
              value={filterLocation}
              onChange={(e) => setFilterLocation(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">All Locations</option>
              {locations.map((location) => (
                <option key={location.id} value={location.id}>
                  {location.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Status
            </label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">All Status</option>
              <option value="present">Present</option>
              <option value="late">Late</option>
              <option value="absent">Absent</option>
            </select>
          </div>
          <div className="flex items-end gap-2">
            <button
              onClick={handleFilter}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Apply
            </button>
            <button
              onClick={handleClearFilter}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
            >
              Clear
            </button>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : attendances.length === 0 ? (
          <div className="text-center py-12">
            <svg
              className="mx-auto h-12 w-12 text-gray-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
              />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900">No attendance records</h3>
            <p className="mt-1 text-sm text-gray-500">
              No attendance records found with the current filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Full Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Email
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Phone
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Location
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Check In Time
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Check Out Time
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {attendances.map((attendance) => (
                  <tr key={attendance.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {attendance.user?.full_name || 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {attendance.user?.email || 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {attendance.user?.phone || 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {attendance.location?.name || 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {formatDate(attendance.check_in_time)}
                      </div>
                      <div className="text-xs text-gray-500">
                        {formatTime(attendance.check_in_time)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {attendance.check_out_time ? formatDate(attendance.check_out_time) : '-'}
                      </div>
                      <div className="text-xs text-gray-500">
                        {attendance.check_out_time ? formatTime(attendance.check_out_time) : '-'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(attendance.status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <button
                        onClick={() => handleDelete(attendance.id)}
                        className="text-red-600 hover:text-red-900"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
