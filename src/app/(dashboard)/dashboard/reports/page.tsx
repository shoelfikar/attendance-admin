'use client';

import { useState, useEffect } from 'react';
import { reportsApi, DailyReport } from '@/lib/api/reports';
import { attendancesApi } from '@/lib/api/attendances';
import { usersApi } from '@/lib/api/users';
import { Attendance, User } from '@/types';

export default function ReportsPage() {
  const [reportType, setReportType] = useState<'daily' | 'range'>('daily');
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [startDate, setStartDate] = useState(
    new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);

  const [dailyReport, setDailyReport] = useState<DailyReport | null>(null);
  const [rangeReports, setRangeReports] = useState<DailyReport[]>([]);
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    if (reportType === 'daily') {
      loadDailyReport();
    } else {
      loadRangeReport();
    }
  }, [reportType, selectedDate, startDate, endDate]);

  const loadUsers = async () => {
    try {
      const data = await usersApi.getAll();
      setUsers(data);
    } catch (err) {
      console.error('Error loading users:', err);
    }
  };

  const loadDailyReport = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // For now, we'll calculate the report from attendance data
      const attendanceData = await attendancesApi.getAll({ date: selectedDate });
      setAttendances(attendanceData);

      const present = attendanceData.filter((a) => a.status === 'present').length;
      const late = attendanceData.filter((a) => a.status === 'late').length;
      const absent = attendanceData.filter((a) => a.status === 'absent').length;
      const totalUsers = users.length;
      const attendanceRate = totalUsers > 0 ? ((present + late) / totalUsers) * 100 : 0;

      setDailyReport({
        date: selectedDate,
        total_users: totalUsers,
        present,
        late,
        absent,
        attendance_rate: attendanceRate,
      });
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load report');
      console.error('Error loading daily report:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const loadRangeReport = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const attendanceData = await attendancesApi.getAll();
      setAttendances(attendanceData);

      // Group attendances by date
      const reportsByDate: { [key: string]: DailyReport } = {};

      attendanceData.forEach((attendance) => {
        const date = new Date(attendance.check_in_time).toISOString().split('T')[0];

        if (!reportsByDate[date]) {
          reportsByDate[date] = {
            date,
            total_users: users.length,
            present: 0,
            late: 0,
            absent: 0,
            attendance_rate: 0,
          };
        }

        if (attendance.status === 'present') reportsByDate[date].present++;
        if (attendance.status === 'late') reportsByDate[date].late++;
        if (attendance.status === 'absent') reportsByDate[date].absent++;
      });

      // Calculate attendance rates
      Object.values(reportsByDate).forEach((report) => {
        const totalUsers = report.total_users;
        if (totalUsers > 0) {
          report.attendance_rate = ((report.present + report.late) / totalUsers) * 100;
        }
      });

      const reports = Object.values(reportsByDate)
        .filter((r) => r.date >= startDate && r.date <= endDate)
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

      setRangeReports(reports);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load report');
      console.error('Error loading range report:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const exportToCSV = () => {
    let csvContent = '';
    let filename = '';

    if (reportType === 'daily' && dailyReport) {
      csvContent = 'Metric,Value\n';
      csvContent += `Date,${dailyReport.date}\n`;
      csvContent += `Total Users,${dailyReport.total_users}\n`;
      csvContent += `Present,${dailyReport.present}\n`;
      csvContent += `Late,${dailyReport.late}\n`;
      csvContent += `Absent,${dailyReport.absent}\n`;
      csvContent += `Attendance Rate,${dailyReport.attendance_rate.toFixed(2)}%\n`;
      filename = `daily-report-${dailyReport.date}.csv`;
    } else {
      csvContent = 'Date,Total Users,Present,Late,Absent,Attendance Rate\n';
      rangeReports.forEach((report) => {
        csvContent += `${report.date},${report.total_users},${report.present},${report.late},${report.absent},${report.attendance_rate.toFixed(2)}%\n`;
      });
      filename = `range-report-${startDate}-to-${endDate}.csv`;
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportAttendanceDetailsToCSV = () => {
    let csvContent = 'User ID,Location ID,Date,Check In,Check Out,Status,Work Status\n';

    attendances.forEach((attendance) => {
      const date = new Date(attendance.check_in_time).toISOString().split('T')[0];
      const checkIn = new Date(attendance.check_in_time).toLocaleTimeString();
      const checkOut = attendance.check_out_time
        ? new Date(attendance.check_out_time).toLocaleTimeString()
        : '-';

      csvContent += `${attendance.user_id},${attendance.location_id},${date},${checkIn},${checkOut},${attendance.status},${attendance.work_status}\n`;
    });

    const filename = reportType === 'daily'
      ? `attendance-details-${selectedDate}.csv`
      : `attendance-details-${startDate}-to-${endDate}.csv`;

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getMaxValue = () => {
    if (reportType === 'daily' && dailyReport) {
      return Math.max(dailyReport.present, dailyReport.late, dailyReport.absent, 1);
    }
    return Math.max(...rangeReports.map((r) => Math.max(r.present, r.late, r.absent)), 1);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports & Analytics</h1>
          <p className="mt-1 text-sm text-gray-500">
            View attendance statistics and export reports
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={exportToCSV}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center"
          >
            <svg
              className="w-5 h-5 mr-2"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            Export Summary
          </button>
          <button
            onClick={exportAttendanceDetailsToCSV}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center"
          >
            <svg
              className="w-5 h-5 mr-2"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            Export Details
          </button>
        </div>
      </div>

      {/* Report Type & Date Selection */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Report Type
            </label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value as 'daily' | 'range')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="daily">Daily Report</option>
              <option value="range">Date Range</option>
            </select>
          </div>

          {reportType === 'daily' ? (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Select Date
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          ) : (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      )}

      {/* Daily Report */}
      {!isLoading && reportType === 'daily' && dailyReport && (
        <>
          {/* Statistics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Users</p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">
                    {dailyReport.total_users}
                  </p>
                </div>
                <div className="bg-blue-100 rounded-full p-3">
                  <svg
                    className="w-8 h-8 text-blue-600"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                    />
                  </svg>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Present</p>
                  <p className="text-3xl font-bold text-green-600 mt-1">
                    {dailyReport.present}
                  </p>
                </div>
                <div className="bg-green-100 rounded-full p-3">
                  <svg
                    className="w-8 h-8 text-green-600"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Late</p>
                  <p className="text-3xl font-bold text-yellow-600 mt-1">
                    {dailyReport.late}
                  </p>
                </div>
                <div className="bg-yellow-100 rounded-full p-3">
                  <svg
                    className="w-8 h-8 text-yellow-600"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Absent</p>
                  <p className="text-3xl font-bold text-red-600 mt-1">
                    {dailyReport.absent}
                  </p>
                </div>
                <div className="bg-red-100 rounded-full p-3">
                  <svg
                    className="w-8 h-8 text-red-600"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* Bar Chart */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Attendance Breakdown
            </h2>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-sm text-gray-600">Present</span>
                  <span className="text-sm font-semibold text-gray-900">
                    {dailyReport.present}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-green-600 h-3 rounded-full transition-all"
                    style={{
                      width: `${(dailyReport.present / getMaxValue()) * 100}%`,
                    }}
                  ></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-sm text-gray-600">Late</span>
                  <span className="text-sm font-semibold text-gray-900">
                    {dailyReport.late}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-yellow-600 h-3 rounded-full transition-all"
                    style={{
                      width: `${(dailyReport.late / getMaxValue()) * 100}%`,
                    }}
                  ></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-sm text-gray-600">Absent</span>
                  <span className="text-sm font-semibold text-gray-900">
                    {dailyReport.absent}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-red-600 h-3 rounded-full transition-all"
                    style={{
                      width: `${(dailyReport.absent / getMaxValue()) * 100}%`,
                    }}
                  ></div>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-gray-200">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Attendance Rate</span>
                <span className="text-2xl font-bold text-blue-600">
                  {dailyReport.attendance_rate.toFixed(1)}%
                </span>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Range Report */}
      {!isLoading && reportType === 'range' && rangeReports.length > 0 && (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">
              Date Range Report ({startDate} to {endDate})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total Users
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Present
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Late
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Absent
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Attendance Rate
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {rangeReports.map((report) => (
                  <tr key={report.date} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {new Date(report.date).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {report.total_users}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600 font-semibold">
                      {report.present}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-yellow-600 font-semibold">
                      {report.late}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600 font-semibold">
                      {report.absent}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-blue-600 font-semibold">
                      {report.attendance_rate.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* No Data */}
      {!isLoading && reportType === 'range' && rangeReports.length === 0 && (
        <div className="bg-white rounded-lg shadow p-12 text-center">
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
              d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
            />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No data available</h3>
          <p className="mt-1 text-sm text-gray-500">
            No attendance records found for the selected date range.
          </p>
        </div>
      )}
    </div>
  );
}
