import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../providers/AuthProvider';
import { apiClient } from '../../services/apiClient';
import { 
  Car, 
  MapPin, 
  Calendar, 
  Clock, 
  ArrowRight, 
  RefreshCw, 
  Sparkles, 
  ShieldCheck, 
  CheckCircle2, 
  AlertCircle,
  Tag,
  QrCode
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion, type Variants } from 'motion/react';
import { Card } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';

interface Reservation {
  id: string;
  parkingSpaceId: string;
  renterId?: string;
  vehicleId?: string;
  startTime: string;
  endTime: string;
  status: string;
  amount: number;
}

interface Vehicle {
  id: string;
  plateReference: string;
  type: string;
  brandName?: string;
  modelName?: string;
  ownerName?: string;
}

interface ParkingSpace {
  id: string;
  title: string;
  address: string;
  type?: string;
  pricePerHour?: number;
  features?: string | string[];
}

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
    },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: "easeOut" },
  },
};

export const Dashboard: React.FC = () => {
  const auth = useAuth();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [vehiclesMap, setVehiclesMap] = useState<Record<string, Vehicle>>({});
  const [userVehicles, setUserVehicles] = useState<Vehicle[]>([]);
  const [spacesMap, setSpacesMap] = useState<Record<string, ParkingSpace>>({});
  const [vehicleCount, setVehicleCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [recentFilter, setRecentFilter] = useState<'ALL' | 'ACTIVE_UPCOMING' | 'PAST'>('ALL');

  const fetchDashboardData = () => {
    if (!auth.user?.access_token) return;
    setIsRefreshing(true);
    apiClient.get('/users/me').then(res => {
      const userId = res.data.id;
      Promise.all([
        apiClient.get<Reservation[]>(`/reservations/renter/${userId}`),
        apiClient.get<Vehicle[]>('/vehicles')
      ]).then(async ([resRes, vehRes]) => {
        const reservationsData = resRes.data || [];
        const vehiclesData = vehRes.data || [];
        setReservations(reservationsData);
        setUserVehicles(vehiclesData);
        setVehicleCount(vehiclesData.length);

        const vMap: Record<string, Vehicle> = {};
        vehiclesData.forEach(v => {
          vMap[v.id] = v;
        });
        setVehiclesMap(vMap);

        // Fetch space details for each unique parkingSpaceId
        const uniqueSpaceIds = Array.from(new Set(reservationsData.map(r => r.parkingSpaceId)));
        const sMap: Record<string, ParkingSpace> = {};
        await Promise.all(
          uniqueSpaceIds.map(async id => {
            try {
              const sRes = await apiClient.get<ParkingSpace>(`/parking-spaces/${id}`);
              sMap[id] = sRes.data;
            } catch (err) {
              sMap[id] = {
                id,
                title: `Space #${id.substring(0, 8)}`,
                address: 'Parking Facility'
              };
            }
          })
        );
        setSpacesMap(sMap);

        setIsLoading(false);
        setIsRefreshing(false);
      }).catch(err => {
        console.error("Dashboard fetch error:", err);
        setIsLoading(false);
        setIsRefreshing(false);
      });
    }).catch(err => {
      console.error("User fetch error:", err);
      setIsLoading(false);
      setIsRefreshing(false);
    });
  };

  useEffect(() => {
    fetchDashboardData();
  }, [auth.user]);

  const getBookingTemporalInfo = (res: Reservation) => {
    const now = Date.now();
    const start = new Date(res.startTime).getTime();
    const end = res.endTime ? new Date(res.endTime).getTime() : start + 3600000;

    let isPast = false;
    let isActive = false;
    let isUpcoming = false;

    if (res.status === 'CANCELLED') {
      isPast = true;
    } else if (res.status === 'COMPLETED' || end < now) {
      isPast = true;
    } else if (res.status === 'ACTIVE' || (start <= now && end >= now)) {
      isActive = true;
    } else {
      isUpcoming = true;
    }

    return { isPast, isActive, isUpcoming, start, end };
  };

  const stats = useMemo(() => {
    let upcoming = 0;
    let completed = 0;
    let active = 0;

    reservations.forEach(r => {
      const { isPast, isActive, isUpcoming } = getBookingTemporalInfo(r);
      if (isActive) active++;
      else if (isUpcoming) upcoming++;
      else if (isPast && r.status !== 'CANCELLED') completed++;
    });

    return { upcoming, completed, active };
  }, [reservations]);

  const recentBookings = useMemo(() => {
    const sorted = [...reservations].sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
    if (recentFilter === 'ACTIVE_UPCOMING') {
      return sorted.filter(r => {
        const { isActive, isUpcoming } = getBookingTemporalInfo(r);
        return isActive || isUpcoming;
      }).slice(0, 6);
    }
    if (recentFilter === 'PAST') {
      return sorted.filter(r => {
        const { isPast } = getBookingTemporalInfo(r);
        return isPast;
      }).slice(0, 6);
    }
    return sorted.slice(0, 6);
  }, [reservations, recentFilter]);

  const getStatusBadge = (res: Reservation) => {
    const { isPast, isActive, isUpcoming } = getBookingTemporalInfo(res);

    if (res.status === 'CANCELLED') {
      return <Badge variant="destructive">Cancelled</Badge>;
    }
    if (isActive) {
      return (
        <Badge variant="emerald" className="gap-1 font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Active (Parked Now)
        </Badge>
      );
    }
    if (isUpcoming) {
      if (res.status === 'HOLD' || res.status === 'PENDING_PAYMENT') {
        return <Badge variant="amber" className="font-bold">Pending Hold</Badge>;
      }
      return <Badge variant="blue" className="font-bold">Confirmed • Upcoming</Badge>;
    }
    if (isPast) {
      return <Badge variant="secondary" className="font-bold text-gray-600 bg-gray-100">Completed • Past</Badge>;
    }
    return <Badge variant="outline">{res.status}</Badge>;
  };

  // Helper to format date and time duration
  const formatBookingSchedule = (startIso: string, endIso?: string) => {
    const startObj = new Date(startIso);
    const endObj = endIso ? new Date(endIso) : new Date(startObj.getTime() + 7200000);

    const dateStr = startObj.toLocaleDateString([], {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });

    const startTimeStr = startObj.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });

    const endTimeStr = endObj.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });

    const durationHours = Math.max(1, Math.round((endObj.getTime() - startObj.getTime()) / 3600000));

    return { dateStr, startTimeStr, endTimeStr, durationHours };
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
        <p className="text-xs text-gray-500 font-medium">Loading your driver dashboard...</p>
      </div>
    );
  }

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="max-w-7xl mx-auto space-y-6 sm:space-y-8 pb-10"
    >
      
      {/* Banner */}
      <motion.div 
        variants={itemVariants}
        className="bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-900 rounded-3xl shadow-lg shadow-blue-900/15 p-6 sm:p-8 lg:p-10 relative overflow-hidden text-white"
      >
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
        
        <div className="flex justify-between items-start relative z-10">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/10 border border-white/20 backdrop-blur-xs mb-3">
              <Sparkles size={13} className="text-blue-300" />
              <span>Driver Overview</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white mb-2 tracking-tight">
              Welcome back, {auth.user?.profile.given_name || 'Driver'}!
            </h2>
            <p className="text-blue-100 text-sm sm:text-base max-w-2xl mb-6 leading-relaxed">
              Find your next parking spot effortlessly. You have {stats.upcoming} upcoming and {stats.active} currently active {stats.upcoming + stats.active === 1 ? 'booking' : 'bookings'}.
            </p>
          </div>
          <button 
            onClick={fetchDashboardData}
            className={`text-white p-2.5 rounded-xl hover:bg-white/10 active:bg-white/20 transition-colors shrink-0 cursor-pointer ${isRefreshing ? 'animate-spin' : ''}`}
            title="Refresh Dashboard"
          >
            <RefreshCw size={20} />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 relative z-10">
          <Link to="/renter/search">
            <Button variant="outline" size="default" className="bg-white text-blue-700 hover:bg-blue-50 font-bold border-none shadow-sm">
              <MapPin size={17} />
              <span>Find Parking Now</span>
            </Button>
          </Link>
          <Link to="/renter/vehicles">
            <Button variant="ghost" size="default" className="text-white hover:bg-white/15 font-bold border border-white/20">
              <Car size={17} />
              <span>Manage Vehicles ({vehicleCount})</span>
            </Button>
          </Link>
        </div>
      </motion.div>

      {/* Overview Cards */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        <Link to="/renter/vehicles" className="block">
          <Card hoverEffect={true} className="p-6 bg-white border-gray-200/90 shadow-2xs h-full flex flex-col justify-between group">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="text-blue-600 bg-blue-50/80 p-3 rounded-2xl border border-blue-100">
                  <Car size={24} />
                </div>
                <Badge variant="blue" className="text-[10px] font-bold">Garage</Badge>
              </div>
              <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">My Registered Vehicles</h3>
              <p className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight">{vehicleCount}</p>
            </div>
            <p className="text-xs text-gray-500 mt-4 flex items-center justify-between border-t border-gray-100 pt-3">
              <span>{vehicleCount === 0 ? 'No vehicle added yet' : `${vehicleCount} ready for parking`}</span>
              <ArrowRight size={14} className="text-blue-600 group-hover:translate-x-1 transition-transform" />
            </p>
          </Card>
        </Link>
        
        <Card hoverEffect={true} className="p-6 bg-white border-gray-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div className="text-emerald-600 bg-emerald-50/80 p-3 rounded-2xl border border-emerald-100">
              <Clock size={24} />
            </div>
            <Badge variant="emerald" className="text-[10px] font-bold">Current</Badge>
          </div>
          <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Active & Upcoming</h3>
          <p className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight">{stats.active + stats.upcoming}</p>
          <p className="text-xs text-gray-500 mt-4 border-t border-gray-100 pt-3">
            <span className="font-semibold text-emerald-600">{stats.active} parked now</span> &bull; <span>{stats.upcoming} upcoming</span>
          </p>
        </Card>

        <Card hoverEffect={true} className="p-6 bg-white border-gray-200/90 shadow-2xs sm:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between mb-4">
            <div className="text-purple-600 bg-purple-50/80 p-3 rounded-2xl border border-purple-100">
              <Calendar size={24} />
            </div>
            <Badge variant="secondary" className="text-[10px] font-bold">Trips</Badge>
          </div>
          <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Total Trips</h3>
          <p className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight">{reservations.length}</p>
          <p className="text-xs text-gray-500 mt-4 border-t border-gray-100 pt-3">
            <span className="font-semibold text-purple-700">{stats.completed} successfully completed</span>
          </p>
        </Card>
      </motion.div>

      {/* Recent Trips Section */}
      <motion.div variants={itemVariants} className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg sm:text-xl font-bold text-gray-900 tracking-tight">Recent Bookings</h3>
            <p className="text-xs text-gray-500">Accurate booking information, assigned vehicles, and schedule details.</p>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Filter Tabs */}
            <div className="flex items-center bg-gray-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setRecentFilter('ALL')}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  recentFilter === 'ALL' ? 'bg-white text-gray-900 shadow-2xs' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                All ({reservations.length})
              </button>
              <button
                type="button"
                onClick={() => setRecentFilter('ACTIVE_UPCOMING')}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  recentFilter === 'ACTIVE_UPCOMING' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                Active / Upcoming ({stats.active + stats.upcoming})
              </button>
              <button
                type="button"
                onClick={() => setRecentFilter('PAST')}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  recentFilter === 'PAST' ? 'bg-white text-gray-700 shadow-2xs' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                Past Trips ({stats.completed})
              </button>
            </div>

            <Link 
              to="/renter/reservations" 
              className="hidden sm:inline-flex text-blue-600 font-bold hover:underline items-center text-xs ml-2"
            >
              View All <ArrowRight size={14} className="ml-1" />
            </Link>
          </div>
        </div>
        
        <Card className="divide-y divide-gray-100 overflow-hidden shadow-2xs border-gray-200/90 bg-white">
          {recentBookings.length === 0 ? (
            <div className="p-8 sm:p-12 text-center text-gray-500 text-sm">
              <Car className="mx-auto h-10 w-10 text-gray-300 mb-2" />
              <p className="font-medium text-gray-700">No bookings match this filter.</p>
              <p className="text-xs text-gray-400 mt-1">Ready to park somewhere? Reserve a spot from Search.</p>
              <div className="mt-4">
                <Link to="/renter/search">
                  <Button size="sm" variant="primary">
                    Find Parking
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            recentBookings.map(res => {
              const space = spacesMap[res.parkingSpaceId];
              const spaceTitle = space?.title || `Space #${res.parkingSpaceId.substring(0, 8)}`;
              const spaceAddress = space?.address || 'Parking Location';
              const spaceType = space?.type || 'Standard Space';
              const schedule = formatBookingSchedule(res.startTime, res.endTime);

              // Find vehicle details
              let vehicle = res.vehicleId ? vehiclesMap[res.vehicleId] : undefined;
              // If not linked explicitly, fallback to first vehicle if user has one
              if (!vehicle && userVehicles.length === 1) {
                vehicle = userVehicles[0];
              }

              return (
                <div 
                  key={res.id} 
                  className="p-5 sm:p-6 hover:bg-slate-50/70 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                >
                  {/* Left: Space info and schedule */}
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="bg-blue-50/80 p-3.5 rounded-2xl shrink-0 text-blue-600 border border-blue-100/80 mt-0.5">
                      <MapPin className="h-6 w-6" />
                    </div>
                    
                    <div className="min-w-0 space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-bold text-gray-900 text-base sm:text-lg tracking-tight line-clamp-1">
                          {spaceTitle}
                        </h4>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md border border-slate-200">
                          {spaceType}
                        </span>
                      </div>

                      <p className="text-xs text-gray-500 flex items-center">
                        <MapPin size={13} className="mr-1 text-gray-400 shrink-0" />
                        <span className="line-clamp-1">{spaceAddress}</span>
                      </p>

                      {/* Detailed Schedule (Date, Start -> End, Duration) */}
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs text-gray-600">
                        <span className="flex items-center font-medium">
                          <Calendar size={13} className="mr-1 text-blue-600 shrink-0" />
                          {schedule.dateStr}
                        </span>
                        <span className="text-gray-300">•</span>
                        <span className="flex items-center font-medium">
                          <Clock size={13} className="mr-1 text-emerald-600 shrink-0" />
                          {schedule.startTimeStr} → {schedule.endTimeStr}
                        </span>
                        <span className="text-[11px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">
                          {schedule.durationHours} hr{schedule.durationHours > 1 ? 's' : ''}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Middle: Vehicle Information Badge */}
                  <div className="bg-gray-50/90 rounded-2xl p-3 border border-gray-200/80 shrink-0 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-white border border-gray-200 flex items-center justify-center text-gray-700 shrink-0 shadow-2xs">
                      <Car size={16} />
                    </div>
                    <div className="min-w-0 pr-2">
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Reserved Vehicle</p>
                      {vehicle ? (
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs font-bold text-gray-900 truncate">
                            {vehicle.brandName ? `${vehicle.brandName} ${vehicle.modelName || ''}`.trim() : vehicle.type}
                          </span>
                          <span className="text-[10px] font-mono font-bold bg-amber-100 text-amber-900 border border-amber-300 px-1.5 py-0.2 rounded shadow-2xs uppercase">
                            {vehicle.plateReference}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs font-medium text-gray-500">
                          Standard Registered Vehicle
                        </span>
                      )}
                    </div>
                  </div>
                  
                  {/* Right: Price, Status and Action */}
                  <div className="flex items-center justify-between lg:justify-end gap-5 border-t lg:border-t-0 pt-3 lg:pt-0 border-gray-100">
                    <div className="text-left lg:text-right">
                      <p className="font-black text-gray-900 text-base sm:text-lg tracking-tight">
                        ${res.amount.toFixed(2)}
                      </p>
                      <div className="mt-1">
                        {getStatusBadge(res)}
                      </div>
                    </div>

                    <Link 
                      to="/renter/reservations" 
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 active:bg-blue-200 transition-colors shrink-0"
                      title="View Pass & Ticket"
                    >
                      <QrCode size={15} />
                      <span className="hidden sm:inline">Pass</span>
                      <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              );
            })
          )}
        </Card>
      </motion.div>
    </motion.div>
  );
};
