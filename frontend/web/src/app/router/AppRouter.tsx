import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LandingPage } from '../../pages/public/LandingPage';
import { Dashboard } from '../../pages/auth/Dashboard';
import { RenterLayout } from '../../layouts/RenterLayout';
import { MyReservationsPage } from '../../pages/renter/MyReservationsPage';
import { VehiclesPage } from '../../pages/renter/VehiclesPage';
import { SearchPage } from '../../pages/renter/SearchPage';
import { ProfilePage } from '../../pages/renter/ProfilePage';
import { OwnerLayout } from '../../layouts/OwnerLayout';
import { OwnerDashboard } from '../../pages/owner/OwnerDashboard';
import { ManageParkingPage } from '../../pages/owner/ManageParkingPage';
import { AddParkingSpacePage } from '../../pages/owner/AddParkingSpacePage';
import { OwnerReservationsPage } from '../../pages/owner/OwnerReservationsPage';
import { OwnerPayoutsPage } from '../../pages/owner/OwnerPayoutsPage';
import { AdminLayout } from '../../layouts/AdminLayout';
import { AdminDashboard } from '../../pages/admin/AdminDashboard';
import { Login } from '../../pages/auth/Login';
import { useAuth } from '../../providers/AuthProvider';
import { setAuthToken } from '../../services/apiClient';

const RoleProtectedRoute = ({ allowedRole, children }: { allowedRole: 'renter' | 'owner' | 'admin', children: React.ReactNode }) => {
  const auth = useAuth();
  
  useEffect(() => {
    if (auth.user?.access_token) {
      setAuthToken(auth.user.access_token);
    }
  }, [auth.user]);

  if (auth.isLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50"><div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div></div>;
  }
  
  if (!auth.isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const roles = auth.user?.profile.roles || auth.user?.profile.realm_access?.roles || [];
  const isOwner = roles.includes('ROLE_OWNER');
  const isAdmin = roles.includes('ROLE_ADMIN');

  if (allowedRole === 'owner' && !isOwner && !isAdmin) {
    return <Navigate to="/renter/dashboard" replace />;
  }
  if (allowedRole === 'renter' && isOwner && !isAdmin) {
    return <Navigate to="/owner/dashboard" replace />;
  }
  if (allowedRole === 'admin' && !isAdmin) {
    return <Navigate to={isOwner ? "/owner/dashboard" : "/renter/dashboard"} replace />;
  }

  return <>{children}</>;
};

const DashboardRedirect = () => {
  const auth = useAuth();
  if (auth.isLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50"><div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div></div>;
  }
  if (!auth.isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  const roles = auth.user?.profile.roles || auth.user?.profile.realm_access?.roles || [];
  if (roles.includes('ROLE_OWNER')) {
    return <Navigate to="/owner/dashboard" replace />;
  }
  if (roles.includes('ROLE_ADMIN')) {
    return <Navigate to="/admin/dashboard" replace />;
  }
  return <Navigate to="/renter/dashboard" replace />;
};

const Callback = () => {
  const auth = useAuth();
  
  if (auth.isLoading) {
    return <div className="p-8 text-center">Processing login callback...</div>;
  }
  if (auth.error) {
    return <div className="p-8 text-center text-red-500">Error: {auth.error.message}</div>;
  }
  if (auth.isAuthenticated) {
    const roles = auth.user?.profile.roles || auth.user?.profile.realm_access?.roles || [];
    if (roles.includes('ROLE_OWNER')) {
      return <Navigate to="/owner/dashboard" replace />;
    }
    return <Navigate to="/renter/dashboard" replace />;
  }
  return <div className="p-8 text-center">Completing login...</div>;
};

export const AppRouter: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/callback" element={<Callback />} />
        <Route path="/dashboard" element={<DashboardRedirect />} />
        
        {/* Renter Portal using Layout */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/renter" element={<RoleProtectedRoute allowedRole="renter"><RenterLayout /></RoleProtectedRoute>}>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="reservations" element={<MyReservationsPage />} />
          <Route path="vehicles" element={<VehiclesPage />} />
          <Route path="search" element={<SearchPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route index element={<Navigate to="/renter/dashboard" replace />} />
        </Route>

        {/* Owner Portal using Layout */}
        <Route path="/owner" element={<RoleProtectedRoute allowedRole="owner"><OwnerLayout /></RoleProtectedRoute>}>
          <Route path="dashboard" element={<OwnerDashboard />} />
          <Route path="parking" element={<ManageParkingPage />} />
          <Route path="parking/new" element={<AddParkingSpacePage />} />
          <Route path="reservations" element={<OwnerReservationsPage />} />
          <Route path="payouts" element={<OwnerPayoutsPage />} />
          <Route index element={<Navigate to="/owner/dashboard" replace />} />
        </Route>

        {/* Admin Portal using Layout */}
        <Route path="/admin" element={<RoleProtectedRoute allowedRole="admin"><AdminLayout /></RoleProtectedRoute>}>
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};
