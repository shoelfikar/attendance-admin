export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          Attendance Admin Dashboard
        </h1>
        <p className="text-gray-600 mb-8">
          Welcome to the attendance management system
        </p>
        <div className="bg-white p-6 rounded-lg shadow-md max-w-md mx-auto">
          <h2 className="text-xl font-semibold mb-4">System Status</h2>
          <div className="space-y-2 text-left">
            <div className="flex justify-between">
              <span className="text-gray-600">Frontend:</span>
              <span className="text-green-600 font-medium">Ready</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Backend API:</span>
              <span className="text-yellow-600 font-medium">Pending</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Database:</span>
              <span className="text-yellow-600 font-medium">Pending</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
