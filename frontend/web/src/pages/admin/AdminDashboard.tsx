import React from 'react';
import { Users, TrendingUp, AlertCircle, Database } from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  return (
    <div className="max-w-6xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">System Overview</h2>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
        <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-xs border border-gray-200">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Total Users</h3>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <Users size={20} />
            </div>
          </div>
          <p className="text-3xl font-black text-gray-900">1,248</p>
          <p className="text-xs text-emerald-600 mt-2 font-bold">&uarr; 12% from last week</p>
        </div>
        
        <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-xs border border-gray-200">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Active Listings</h3>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <Database size={20} />
            </div>
          </div>
          <p className="text-3xl font-black text-gray-900">482</p>
          <p className="text-xs text-emerald-600 mt-2 font-bold">&uarr; 5% from last week</p>
        </div>

        <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-xs border border-gray-200">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Platform Revenue</h3>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <TrendingUp size={20} />
            </div>
          </div>
          <p className="text-3xl font-black text-gray-900">₹84,590</p>
          <p className="text-xs text-emerald-600 mt-2 font-bold">&uarr; 22% from last week</p>
        </div>

        <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-xs border border-gray-200">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">System Alerts</h3>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <AlertCircle size={20} />
            </div>
          </div>
          <p className="text-3xl font-black text-gray-900">0</p>
          <p className="text-xs text-emerald-600 mt-2 font-bold">All systems operational</p>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 h-64 flex items-center justify-center">
        <p className="text-gray-400 font-mono">Grafana / Kibana Integration Placeholder</p>
      </div>
    </div>
  );
};
