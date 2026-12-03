import React, { useState, useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../providers/AuthProvider';
import { 
  MapPin, 
  Building, 
  LogOut, 
  LayoutDashboard, 
  Calendar, 
  DollarSign,
  Menu,
  X,
  Car
} from 'lucide-react';
import { NotificationBell } from '../components/common/NotificationBell';
import { AiChatbot } from '../components/ai/AiChatbot';
import { motion } from 'motion/react';

export const OwnerLayout: React.FC = () => {
  const auth = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close mobile drawer on route navigation
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const navItems = [
    { label: 'Overview', path: '/owner/dashboard', icon: LayoutDashboard },
    { label: 'My Spaces', path: '/owner/parking', icon: MapPin },
    { label: 'Reservations', path: '/owner/reservations', icon: Calendar },
    { label: 'Payouts', path: '/owner/payouts', icon: DollarSign },
  ];

  const isCurrentRoute = (path: string) => {
    return location.pathname === path || (path !== '/owner/dashboard' && location.pathname.startsWith(path));
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-gray-50 text-slate-800">
      {/* Mobile Top App Bar (visible on < lg screens) */}
      <header className="lg:hidden sticky top-0 z-40 bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center justify-between shadow-md text-white">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl text-slate-300 hover:text-emerald-400 hover:bg-slate-800 transition-colors"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          <Link to="/owner/dashboard" className="flex items-center gap-2 font-black text-xl text-emerald-400 tracking-tight">
            <Building className="h-6 w-6 text-emerald-400" />
            <span className="text-white">ParkLend</span>
          </Link>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <NotificationBell />
        </div>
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
        className={`fixed top-0 bottom-0 left-0 w-72 max-w-[85vw] bg-slate-900 text-white z-50 shadow-2xl flex flex-col lg:hidden transition-transform duration-300 ease-in-out ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <Link to="/owner/dashboard" className="flex items-center gap-2 text-xl font-black text-emerald-400">
            <Building className="h-6 w-6" /> ParkLend
          </Link>
          <button 
            onClick={() => setMobileMenuOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-5 py-3 bg-slate-800/60 border-b border-slate-800">
          <p className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">Host & Owner Portal</p>
          <p className="text-sm font-bold text-slate-200 truncate">
            {auth.user?.profile.name || auth.user?.profile.preferred_username || 'Host'}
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
                    ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-900/50' 
                    : 'text-slate-300 hover:bg-slate-800 hover:text-emerald-400'
                }`}
              >
                <Icon className={`mr-3 h-5 w-5 ${active ? 'text-white' : 'text-slate-400'}`} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 bg-slate-950/60">
          <button 
            onClick={() => void auth.signoutRedirect()}
            className="flex items-center w-full px-4 py-2.5 text-sm font-semibold text-red-400 hover:bg-red-950/40 hover:text-red-300 rounded-xl transition-colors"
          >
            <LogOut className="mr-3 h-5 w-5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Desktop Persistent Sidebar (visible on lg+ screens) */}
      <aside className="hidden lg:flex flex-col w-64 bg-slate-900 text-white border-r border-slate-800 shrink-0 sticky top-0 h-screen">
        <div className="p-6 border-b border-slate-800">
          <Link to="/owner/dashboard" className="flex items-center text-2xl font-black text-emerald-400 tracking-tight">
            <Building className="mr-2 h-7 w-7 text-emerald-400" />
            <span className="text-white">ParkLend</span>
          </Link>
          <div className="mt-2 inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-950/80 text-emerald-400 border border-emerald-800">
            Owner Portal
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
                    : 'text-slate-300 hover:bg-slate-800 hover:text-emerald-400'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="owner-nav-active-pill"
                    transition={{ type: "spring", bounce: 0.2, duration: 0.35 }}
                    className="absolute inset-0 bg-emerald-600 rounded-xl shadow-sm shadow-emerald-900/50 z-0"
                  />
                )}
                <Icon className={`relative z-10 mr-3 h-5 w-5 ${active ? 'text-white' : 'text-slate-400'}`} />
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 bg-slate-950/40">
          <button 
            onClick={() => void auth.signoutRedirect()}
            className="flex items-center w-full px-3 py-2 text-sm font-semibold text-red-400 hover:text-red-300 hover:bg-slate-800 rounded-lg transition-colors"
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
            <h1 className="text-lg font-bold text-slate-800">
              {navItems.find(i => isCurrentRoute(i.path))?.label || 'Owner Portal'}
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
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-900/95 backdrop-blur-md border-t border-slate-800 py-1 px-2 flex justify-around items-center shadow-lg safe-area-pb text-white">
        {navItems.map(item => {
          const Icon = item.icon;
          const active = isCurrentRoute(item.path);
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center py-1 px-2 min-w-[64px] text-center rounded-lg transition-colors ${
                active ? 'text-emerald-400 font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon size={20} className={active ? 'text-emerald-400' : 'text-slate-400'} />
              <span className="text-[10px] mt-0.5 tracking-tight truncate max-w-[68px]">
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Global AI Assistant */}
      <AiChatbot />
    </div>
  );
};
