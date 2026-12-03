import React, { useState, useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../providers/AuthProvider';
import { 
  Car, 
  User, 
  LogOut, 
  LayoutDashboard, 
  Search as SearchIcon, 
  Calendar, 
  Menu, 
  X,
  Building
} from 'lucide-react';
import { AiChatbot } from '../components/ai/AiChatbot';
import { NotificationBell } from '../components/common/NotificationBell';
import { motion } from 'motion/react';

export const RenterLayout: React.FC = () => {
  const auth = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close mobile drawer on route navigation
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const navItems = [
    { label: 'Dashboard', path: '/renter/dashboard', icon: LayoutDashboard },
    { label: 'My Bookings', path: '/renter/reservations', icon: Calendar },
    { label: 'Find Parking', path: '/renter/search', icon: SearchIcon },
    { label: 'My Vehicles', path: '/renter/vehicles', icon: Car },
    { label: 'Profile', path: '/renter/profile', icon: User },
  ];

  const isCurrentRoute = (path: string) => {
    return location.pathname === path || (path !== '/renter/dashboard' && location.pathname.startsWith(path));
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-gray-50 text-gray-800">
      {/* Mobile Top App Bar (visible on < lg screens) */}
      <header className="lg:hidden sticky top-0 z-40 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl text-gray-600 hover:text-blue-600 hover:bg-blue-50 transition-colors"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          <Link to="/renter/dashboard" className="flex items-center gap-1.5 font-black text-xl text-blue-600 tracking-tight">
            <Car className="h-6 w-6 text-blue-600" />
            <span>ParkLend</span>
          </Link>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <NotificationBell />
        </div>
      </header>

      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 lg:hidden transition-opacity"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Offcanvas Drawer */}
      <aside 
        className={`fixed top-0 bottom-0 left-0 w-72 max-w-[85vw] bg-white z-50 shadow-2xl flex flex-col lg:hidden transition-transform duration-300 ease-in-out ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <Link to="/renter/dashboard" className="flex items-center gap-2 text-xl font-black text-blue-600">
            <Car className="h-6 w-6" /> ParkLend
          </Link>
          <button 
            onClick={() => setMobileMenuOpen(false)}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-5 py-3 bg-blue-50/50 border-b border-blue-100/50">
          <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider">Renter Portal</p>
          <p className="text-sm font-bold text-gray-800 truncate">
            {auth.user?.profile.name || auth.user?.profile.preferred_username || 'Driver'}
          </p>
        </div>

        <nav className="p-3 flex-1 overflow-y-auto space-y-1">
          {navItems.map(item => {
            const Icon = item.icon;
            const active = isCurrentRoute(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                  active 
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-200' 
                    : 'text-gray-600 hover:bg-blue-50 hover:text-blue-700'
                }`}
              >
                <Icon className={`mr-3 h-5 w-5 ${active ? 'text-white' : 'text-gray-400'}`} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-100 bg-gray-50/80">
          <button 
            onClick={() => void auth.signoutRedirect()}
            className="flex items-center w-full px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 rounded-xl transition-colors"
          >
            <LogOut className="mr-3 h-5 w-5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Desktop Persistent Sidebar (visible on lg+ screens) */}
      <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-gray-200 shrink-0 sticky top-0 h-screen">
        <div className="p-6 border-b border-gray-100">
          <Link to="/renter/dashboard" className="flex items-center text-2xl font-black text-blue-600 tracking-tight">
            <Car className="mr-2 h-7 w-7 text-blue-600" />
            <span>ParkLend</span>
          </Link>
          <div className="mt-2 inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
            Renter Portal
          </div>
        </div>

        <nav className="p-4 flex-1 space-y-1 overflow-y-auto">
          {navItems.map(item => {
            const Icon = item.icon;
            const active = isCurrentRoute(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`relative flex items-center px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                  active 
                    ? 'text-white' 
                    : 'text-gray-600 hover:bg-blue-50/80 hover:text-blue-700'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="renter-nav-active-pill"
                    transition={{ type: "spring", bounce: 0.2, duration: 0.35 }}
                    className="absolute inset-0 bg-blue-600 rounded-xl shadow-sm shadow-blue-500/25 z-0"
                  />
                )}
                <Icon className={`relative z-10 mr-3 h-5 w-5 ${active ? 'text-white' : 'text-gray-400'}`} />
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-200 bg-gray-50/50">
          <button 
            onClick={() => void auth.signoutRedirect()}
            className="flex items-center w-full px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <LogOut className="mr-2 h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Desktop Header */}
        <header className="hidden lg:flex bg-white shadow-2xs h-16 items-center justify-between px-8 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-bold text-gray-800">
              {navItems.find(i => isCurrentRoute(i.path))?.label || 'Renter Portal'}
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <NotificationBell />
          </div>
        </header>

        {/* Dynamic Route Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8">
          <div className="container-fluid p-0">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
            >
              <Outlet />
            </motion.div>
          </div>
        </main>
      </div>

      {/* Mobile Bottom Quick-Navigation Bar (visible on < lg screens) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-200 py-1 px-2 flex justify-around items-center shadow-lg safe-area-pb">
        {navItems.map(item => {
          const Icon = item.icon;
          const active = isCurrentRoute(item.path);
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center py-1 px-2 min-w-[56px] text-center rounded-lg transition-colors ${
                active ? 'text-blue-600 font-bold' : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              <Icon size={20} className={active ? 'text-blue-600' : 'text-gray-500'} />
              <span className="text-[10px] mt-0.5 tracking-tight truncate max-w-[64px]">
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>
      
      <AiChatbot />
    </div>
  );
};
