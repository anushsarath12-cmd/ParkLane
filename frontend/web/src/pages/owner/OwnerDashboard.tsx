import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../providers/AuthProvider';
import { apiClient } from '../../services/apiClient';
import { 
  MapPin, 
  Calendar, 
  DollarSign, 
  Activity, 
  ArrowRight, 
  User, 
  Sparkles, 
  TrendingUp, 
  Clock, 
  CheckCircle2, 
  ShieldCheck,
  Zap,
  Tag,
  Building
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/badge';

interface Reservation {
  id: string;
  parkingSpaceId: string;
  renterId: string;
  startTime: string;
  endTime?: string;
  status: string;
  amount: number;
  idempotencyKey?: string;
}

interface ParkingSpace {
  id: string;
  title: string;
  address: string;
  type?: string;
  status: string;
  pricePerHour?: number;
}

export const OwnerDashboard: React.FC = () => {
  const auth = useAuth();
  
  const [spaces, setSpaces] = useState<ParkingSpace[]>([]);
  const [spacesMap, setSpacesMap] = useState<Record<string, ParkingSpace>>({});
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [filterTab, setFilterTab] = useState<'past' | 'upcoming' | 'all'>('past');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (auth.user?.access_token) {
      apiClient.get('/users/me').then(res => {
        const userId = res.data.id;
        
        Promise.all([
          apiClient.get<ParkingSpace[]>(`/parking-spaces/owner/${userId}`),
          apiClient.get<Reservation[]>(`/reservations/owner/${userId}`)
        ]).then(([spacesRes, resRes]) => {
          const sList = spacesRes.data || [];
          const rList = resRes.data || [];
          
          setSpaces(sList);
          
          const map: Record<string, ParkingSpace> = {};
          sList.forEach(s => {
            map[s.id] = s;
          });
          setSpacesMap(map);
          
          setReservations(rList);
          setIsLoading(false);
        }).catch(err => {
          console.error("Failed to load owner dashboard data", err);
          setIsLoading(false);
        });
      });
    }
  }, [auth.user]);

  // Current timestamp for accurate past vs upcoming checks
  const nowMs = Date.now();

  const isPastBooking = (r: Reservation) => {
    if (r.status === 'COMPLETED') return true;
    if (r.status === 'CANCELLED') return false;
    const time = r.endTime ? new Date(r.endTime).getTime() : new Date(r.startTime).getTime();
    return time <= nowMs;
  };

  const isUpcomingBooking = (r: Reservation) => {
    if (r.status === 'COMPLETED' || r.status === 'CANCELLED') return false;
    const time = r.endTime ? new Date(r.endTime).getTime() : new Date(r.startTime).getTime();
    return time > nowMs;
  };

  const stats = useMemo(() => {
    const activeListings = spaces.filter(s => s.status === 'PUBLISHED').length;
    
    let pendingPayouts = 0;
    let upcomingReservations = 0;
    let pastBookingsCount = 0;
    
    reservations.forEach(r => {
      if (r.status !== 'CANCELLED') {
        pendingPayouts += (r.amount * 0.8); // 80% host payout after 20% platform fee
      }
      if (isUpcomingBooking(r)) {
        upcomingReservations++;
      }
      if (isPastBooking(r)) {
        pastBookingsCount++;
      }
    });
    
    return { activeListings, upcomingReservations, pastBookingsCount, pendingPayouts };
  }, [spaces, reservations]);

  // Filtered and sorted bookings based on the active tab
  const displayedBookings = useMemo(() => {
    let list: Reservation[] = [];
    
    if (filterTab === 'past') {
      list = reservations.filter(isPastBooking);
      // Sort past bookings with most recent first
      list.sort((a, b) => {
        const timeA = a.endTime ? new Date(a.endTime).getTime() : new Date(a.startTime).getTime();
        const timeB = b.endTime ? new Date(b.endTime).getTime() : new Date(b.startTime).getTime();
        return timeB - timeA;
      });
    } else if (filterTab === 'upcoming') {
      list = reservations.filter(isUpcomingBooking);
      // Sort upcoming bookings with closest start time first
      list.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
    } else {
      list = [...reservations];
      list.sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
    }

    return list.slice(0, 6);
  }, [reservations, filterTab]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8 pb-10">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-2xl sm:rounded-3xl shadow-lg p-5 sm:p-8 lg:p-10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
        <h2 className="text-2xl sm:text-3xl font-black text-white mb-2 sm:mb-3">
          Welcome back, {auth.user?.profile.given_name || auth.user?.profile.name || 'Partner'}!
        </h2>
        <p className="text-slate-300 text-sm sm:text-base lg:text-lg max-w-2xl leading-relaxed">
          Here is what's happening with your parking inventory today. You have{' '}
          <strong className="text-emerald-400 font-extrabold">{stats.upcomingReservations} upcoming bookings</strong>{' '}
          and <strong className="text-white font-extrabold">{stats.pastBookingsCount} past bookings</strong> across your{' '}
          <strong className="text-white font-extrabold">{stats.activeListings} active spaces</strong>.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-xs border border-gray-200 flex flex-col justify-between group hover:border-emerald-300 transition-colors">
          <div className="flex justify-between items-start mb-4">
            <div className="bg-emerald-100 p-3 rounded-xl text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <MapPin size={22} />
            </div>
            <Link to="/owner/parking" className="text-xs font-bold text-gray-400 hover:text-emerald-600 flex items-center">
              Manage <ArrowRight size={14} className="ml-1" />
            </Link>
          </div>
          <div>
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Active Spaces</h3>
            <p className="text-3xl sm:text-4xl font-black text-gray-900">{stats.activeListings}</p>
          </div>
        </div>

        <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-xs border border-gray-200 flex flex-col justify-between group hover:border-blue-300 transition-colors">
          <div className="flex justify-between items-start mb-4">
            <div className="bg-blue-100 p-3 rounded-xl text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <Calendar size={22} />
            </div>
            <Link to="/owner/reservations" className="text-xs font-bold text-gray-400 hover:text-blue-600 flex items-center">
              View All <ArrowRight size={14} className="ml-1" />
            </Link>
          </div>
          <div>
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Upcoming Bookings</h3>
            <p className="text-3xl sm:text-4xl font-black text-gray-900">{stats.upcomingReservations}</p>
            <p className="text-[11px] text-gray-400 mt-0.5">{stats.pastBookingsCount} past bookings completed</p>
          </div>
        </div>

        <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-xs border border-gray-200 flex flex-col justify-between group hover:border-amber-300 transition-colors sm:col-span-2 lg:col-span-1">
          <div className="flex justify-between items-start mb-4">
            <div className="bg-amber-100 p-3 rounded-xl text-amber-600 group-hover:bg-amber-500 group-hover:text-white transition-colors">
              <DollarSign size={22} />
            </div>
            <Link to="/owner/payouts" className="text-xs font-bold text-gray-400 hover:text-amber-600 flex items-center">
              Payouts <ArrowRight size={14} className="ml-1" />
            </Link>
          </div>
          <div>
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Pending Clearance</h3>
            <p className="text-3xl sm:text-4xl font-black text-gray-900">${stats.pendingPayouts.toFixed(2)}</p>
            <p className="text-[11px] text-gray-400 mt-0.5">80% net host earnings</p>
          </div>
        </div>
      </div>

      {/* Main Content Area: Bookings Feed & Grow Income Accelerator */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 items-start">
        
        {/* Recent & Past Bookings Feed */}
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-xs border border-gray-200 overflow-hidden flex flex-col">
          {/* Header with Filter Tabs */}
          <div className="p-4 sm:p-5 border-b border-gray-100 flex flex-col sm:flex-row justify-between sm:items-center gap-3 bg-gray-50/80">
            <div>
              <h3 className="text-base sm:text-lg font-black text-gray-900 flex items-center gap-2">
                <Activity size={18} className="text-blue-600" />
                {filterTab === 'past' ? 'Past Bookings' : filterTab === 'upcoming' ? 'Upcoming Bookings' : 'All Recent Bookings'}
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Review your actual completed reservations and historical renter bookings.
              </p>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1 bg-gray-200/80 p-1 rounded-xl self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setFilterTab('past')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  filterTab === 'past'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Past ({stats.pastBookingsCount})
              </button>
              <button
                type="button"
                onClick={() => setFilterTab('upcoming')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  filterTab === 'upcoming'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Upcoming ({stats.upcomingReservations})
              </button>
              <button
                type="button"
                onClick={() => setFilterTab('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  filterTab === 'all'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                All ({reservations.length})
              </button>
            </div>
          </div>

          {/* Bookings List */}
          <div className="divide-y divide-gray-100 flex-1">
            {displayedBookings.length === 0 ? (
              <div className="p-10 text-center text-gray-400 flex flex-col items-center justify-center">
                <Calendar size={36} className="mb-2 stroke-1 text-gray-300" />
                <p className="text-sm font-bold text-gray-600">
                  {filterTab === 'past' ? 'No past bookings found' : filterTab === 'upcoming' ? 'No upcoming bookings scheduled' : 'No reservations found'}
                </p>
                <p className="text-xs text-gray-400 mt-0.5 max-w-sm">
                  {filterTab === 'past' 
                    ? 'Completed or ended reservations will appear here with net host payout records.' 
                    : 'When drivers book your parking spaces, they will show up here.'}
                </p>
              </div>
            ) : (
              displayedBookings.map(res => {
                const space = spacesMap[res.parkingSpaceId];
                const isPast = isPastBooking(res);
                const startDate = new Date(res.startTime);
                const endDate = res.endTime ? new Date(res.endTime) : null;
                
                // Calculate duration in hours if end time available
                let durationLabel = '';
                if (endDate) {
                  const hours = Math.round((endDate.getTime() - startDate.getTime()) / 3600000);
                  if (hours > 0) durationLabel = `${hours} hrs`;
                }

                return (
                  <div key={res.id} className="p-4 sm:p-5 hover:bg-slate-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3.5">
                      <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 mt-0.5 ${
                        isPast ? 'bg-slate-100 text-slate-600' : 'bg-blue-50 text-blue-600'
                      }`}>
                        <Building size={20} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-extrabold text-gray-900 text-sm truncate">
                            {space?.title || `Space #${res.parkingSpaceId.substring(0, 8)}`}
                          </p>
                          {space?.type && (
                            <Badge variant="outline" className="text-[10px] uppercase font-bold text-gray-500 py-0">
                              {space.type}
                            </Badge>
                          )}
                        </div>
                        
                        {space?.address && (
                          <p className="text-xs text-gray-500 line-clamp-1 mt-0.5 flex items-center gap-1">
                            <MapPin size={11} className="shrink-0 text-gray-400" />
                            {space.address}
                          </p>
                        )}

                        <div className="flex items-center gap-2 mt-1.5 text-xs text-gray-600 flex-wrap">
                          <span className="flex items-center gap-1 font-semibold text-gray-700">
                            <Calendar size={12} className="text-gray-400" />
                            {startDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                          </span>
                          <span className="text-gray-400">&bull;</span>
                          <span className="flex items-center gap-1 font-mono text-gray-600">
                            <Clock size={12} className="text-gray-400" />
                            {startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            {endDate && ` → ${endDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                          </span>
                          {durationLabel && (
                            <span className="text-[11px] font-bold px-1.5 py-0.2 rounded bg-gray-100 text-gray-600">
                              {durationLabel}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 pt-2 sm:pt-0 border-gray-100 shrink-0">
                      <div className="sm:text-right">
                        <p className="font-black text-gray-900 text-base sm:text-lg">
                          +${(res.amount * 0.8).toFixed(2)}
                        </p>
                        <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">
                          Net Host Payout
                        </p>
                      </div>

                      <div className="mt-1">
                        {res.status === 'COMPLETED' || isPast ? (
                          <Badge variant="secondary" className="text-[10px] font-extrabold uppercase tracking-wider bg-gray-100 text-gray-700 border border-gray-200">
                            COMPLETED • PAST
                          </Badge>
                        ) : res.status === 'ACTIVE' ? (
                          <Badge variant="emerald" className="text-[10px] font-extrabold uppercase tracking-wider">
                            ACTIVE NOW
                          </Badge>
                        ) : res.status === 'CONFIRMED' ? (
                          <Badge variant="blue" className="text-[10px] font-extrabold uppercase tracking-wider">
                            CONFIRMED
                          </Badge>
                        ) : res.status === 'HOLD' ? (
                          <Badge variant="amber" className="text-[10px] font-extrabold uppercase tracking-wider">
                            PENDING HOLD
                          </Badge>
                        ) : (
                          <Badge variant="destructive" className="text-[10px] font-extrabold uppercase tracking-wider">
                            {res.status}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Card Footer Link */}
          <div className="p-3.5 bg-gray-50/90 border-t border-gray-100 flex items-center justify-between text-xs font-bold">
            <span className="text-gray-500">Showing {displayedBookings.length} of {reservations.length} total reservations</span>
            <Link to="/owner/reservations" className="text-blue-600 hover:text-blue-800 flex items-center gap-1 transition-colors">
              View Full History <ArrowRight size={13} />
            </Link>
          </div>
        </div>
        
        {/* Grow Your Income - Host Revenue Accelerator Card */}
        <div className="bg-gradient-to-br from-indigo-950 via-blue-950 to-slate-900 text-white p-6 sm:p-7 rounded-2xl shadow-xl border border-blue-800/40 relative overflow-hidden flex flex-col justify-between">
          {/* Subtle Ambient Background Watermark */}
          <div className="absolute -bottom-10 -right-10 opacity-10 pointer-events-none text-white">
            <MapPin size={200} />
          </div>

          <div>
            {/* Header Badge */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 mb-3.5">
              <Sparkles size={13} className="text-emerald-400" />
              <span>Host Accelerator</span>
            </div>

            {/* Card Title */}
            <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight mb-2.5 flex items-center gap-2">
              <TrendingUp className="text-emerald-400 shrink-0" size={24} />
              <span>Grow Your Income</span>
            </h3>

            {/* Description */}
            <p className="text-blue-100/90 text-xs sm:text-sm leading-relaxed mb-5">
              Maximize your earnings with verified host optimization strategies. Spaces following these best practices generate up to <strong>40% more monthly revenue</strong>.
            </p>

            {/* Actionable Host Tips Checklist */}
            <div className="space-y-3 mb-6">
              <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white/5 border border-white/10">
                <Clock className="text-blue-400 shrink-0 mt-0.5" size={16} />
                <div>
                  <p className="text-xs font-bold text-white">24/7 Availability Rules</p>
                  <p className="text-[11px] text-blue-200">Around-the-clock clearance eliminates gaps between bookings.</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white/5 border border-white/10">
                <Zap className="text-amber-400 shrink-0 mt-0.5" size={16} />
                <div>
                  <p className="text-xs font-bold text-white">Highlight Amenities</p>
                  <p className="text-[11px] text-blue-200">EV charging and CCTV tags command 30% higher hourly rates.</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white/5 border border-white/10">
                <Tag className="text-emerald-400 shrink-0 mt-0.5" size={16} />
                <div>
                  <p className="text-xs font-bold text-white">Competitive Hourly Pricing</p>
                  <p className="text-[11px] text-blue-200">Dynamic rates tailored to local demand keep your spots full.</p>
                </div>
              </div>
            </div>
          </div>

          {/* High-Visibility Call-To-Action Button */}
          <div className="pt-2">
            <Link
              to="/owner/parking"
              className="w-full inline-flex items-center justify-center gap-2 bg-white !text-blue-700 hover:!text-blue-800 font-black px-5 py-3 rounded-xl shadow-lg hover:shadow-xl hover:bg-blue-50 active:scale-[0.98] transition-all text-sm tracking-tight cursor-pointer"
              style={{ color: '#1d4ed8' }}
            >
              <span>Optimize My Listings</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>

      </div>

    </div>
  );
};
