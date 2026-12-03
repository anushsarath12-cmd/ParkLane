import React, { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../providers/AuthProvider';
import { LogOut, LayoutDashboard, Users, Map, Activity, Menu, X, Car } from 'lucide-react';

export const AdminLayout: React.FC = () => {
  const auth = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-gray-50 text-slate-800">
      {/* Mobile Top App Bar */}
      <header className="lg:hidden sticky top-0 z-40 bg-red-950 border-b border-red-900 px-4 py-3 flex items-center justify-between shadow-md text-white">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl text-red-200 hover:text-white hover:bg-red-900 transition-colors"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          <div className="flex items-center gap-2 font-black text-xl text-red-400 tracking-tight">
            <Activity className="h-6 w-6 text-red-400" />
            <span className="text-white">Admin Portal</span>
          </div>
        </div>

        <Link 
          to="/renter/dashboard" 
          className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-red-900 text-red-100 hover:bg-red-800 transition-colors"
        >
          <Car size={14} className="inline mr-1" /> Exit Admin
        </Link>
      </header>

      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 lg:hidden transition-opacity"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Offcanvas Drawer */}
      <aside 
        className={`fixed top-0 bottom-0 left-0 w-72 max-w-[85vw] bg-red-950 text-white z-50 shadow-2xl flex flex-col lg:hidden transition-transform duration-300 ease-in-out ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 border-b border-red-900 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xl font-black text-red-300">
            <Activity className="h-6 w-6 text-red-400" /> ParkLend Admin
          </div>
          <button 
            onClick={() => setMobileMenuOpen(false)}
            className="p-1.5 rounded-lg text-red-300 hover:text-white hover:bg-red-900"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="p-4 flex-1 space-y-1">
          <Link 
            to="/admin/dashboard" 
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
              location.pathname.startsWith('/admin') ? 'bg-red-800 text-white' : 'text-red-200 hover:bg-red-900'
            }`}
          >
            <LayoutDashboard className="mr-3 h-5 w-5" />
            System Metrics
          </Link>
          <button className="flex items-center px-4 py-3 rounded-xl text-sm font-semibold text-red-200 hover:bg-red-900 w-full text-left">
            <Users className="mr-3 h-5 w-5" />
            Manage Users
          </button>
          <button className="flex items-center px-4 py-3 rounded-xl text-sm font-semibold text-red-200 hover:bg-red-900 w-full text-left">
            <Map className="mr-3 h-5 w-5" />
            All Parking Spaces
          </button>
        </nav>

        <div className="p-4 border-t border-red-900 bg-red-950">
          <button 
            onClick={() => void auth.signoutRedirect()}
            className="flex items-center w-full px-4 py-2.5 text-sm font-semibold text-red-300 hover:bg-red-900 rounded-xl transition-colors"
          >
            <LogOut className="mr-3 h-5 w-5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-red-950 text-white border-r border-red-900 shrink-0 sticky top-0 h-screen">
        <div className="p-6 border-b border-red-900">
          <h2 className="text-2xl font-bold flex items-center text-red-400">
            <Activity className="mr-2" /> ParkLend
          </h2>
          <p className="text-xs text-red-300 mt-1 uppercase tracking-wider">Admin Portal</p>
        </div>
        <nav className="p-4 flex-1 space-y-1">
          <Link to="/admin/dashboard" className="flex items-center px-4 py-3 rounded-xl text-sm font-semibold text-white bg-red-800">
            <LayoutDashboard className="mr-3 h-5 w-5" />
            System Metrics
          </Link>
          <button className="flex items-center px-4 py-3 rounded-xl text-sm font-semibold text-red-200 hover:bg-red-900 w-full text-left">
            <Users className="mr-3 h-5 w-5" />
            Manage Users
          </button>
          <button className="flex items-center px-4 py-3 rounded-xl text-sm font-semibold text-red-200 hover:bg-red-900 w-full text-left">
            <Map className="mr-3 h-5 w-5" />
            All Parking Spaces
          </button>
        </nav>
        <div className="p-4 border-t border-red-900">
          <button 
            onClick={() => void auth.signoutRedirect()}
            className="flex items-center text-red-300 hover:text-white text-sm font-semibold w-full px-3 py-2 rounded-lg hover:bg-red-900 transition-colors"
          >
            <LogOut className="mr-3 h-5 w-5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <header className="hidden lg:flex bg-white shadow-2xs h-16 items-center px-8 justify-between border-b border-gray-200">
          <h1 className="text-xl font-semibold text-gray-800">Platform Analytics</h1>
          <a href="/renter/dashboard" className="text-sm font-medium text-blue-600 hover:text-blue-800">Switch Portal &rarr;</a>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="container-fluid p-0">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
