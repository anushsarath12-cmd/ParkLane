import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../providers/AuthProvider';
import { apiClient } from '../../services/apiClient';
import { 
  Calendar, 
  User, 
  QrCode, 
  MessageCircle, 
  MapPin, 
  Search as SearchIcon, 
  DollarSign, 
  ArrowRight,
  Star,
  History,
  Building
} from 'lucide-react';
import { ChatBox } from '../../components/chat/ChatBox';
import { SpaceDetailsModal } from '../../components/common/SpaceDetailsModal';
import { AmenityBadge } from '../../components/common/AmenityBadge';
import { parseAmenities } from '../../constants/amenitiesCatalog';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Select } from '../../components/ui/select';
import { Input } from '../../components/ui/input';
import { motion } from 'motion/react';

interface Reservation {
  id: string;
  parkingSpaceId: string;
  renterId: string;
  startTime: string;
  endTime: string;
  amount: number;
  status: string;
}

interface ParkingSpace {
  id: string;
  title: string;
  address: string;
  latitude?: number;
  longitude?: number;
  type?: string;
  status?: string;
  pricePerHour?: number;
  features?: string | string[];
}

export const OwnerReservationsPage: React.FC = () => {
  const auth = useAuth();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [spacesMap, setSpacesMap] = useState<Record<string, ParkingSpace>>({});
  const [reviewsMap, setReviewsMap] = useState<Record<string, { rating: number; count: number }>>({});
  const [backendUserId, setBackendUserId] = useState<string | null>(null);

  // Search and Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Space Details Mini Page Modal State
  const [selectedSpaceForModal, setSelectedSpaceForModal] = useState<ParkingSpace | null>(null);

  // Chat State
  const [activeChatResId, setActiveChatResId] = useState<string | null>(null);

  useEffect(() => {
    if (auth.user?.access_token) {
      apiClient.get('/users/me').then(res => {
        setBackendUserId(res.data.id);
        fetchData(res.data.id);
      });
    }
  }, [auth.user]);

  const fetchData = (userId: string) => {
    // 1. Fetch Reservations
    apiClient.get<Reservation[]>(`/reservations/owner/${userId}`)
      .then(res => {
        setReservations(res.data);
        
        // Fetch missing space details if any
        res.data.forEach(r => {
          if (!spacesMap[r.parkingSpaceId]) {
            apiClient.get<ParkingSpace>(`/parking-spaces/${r.parkingSpaceId}`)
              .then(sRes => {
                setSpacesMap(prev => ({ ...prev, [sRes.data.id]: sRes.data }));
                fetchSpaceReviews(sRes.data.id);
              })
              .catch(() => {});
          }
        });
      })
      .catch(err => console.error("Failed to fetch owner reservations", err));

    // 2. Fetch Owner's Parking Spaces
    apiClient.get<ParkingSpace[]>(`/parking-spaces/owner/${userId}`)
      .then(res => {
        const map: Record<string, ParkingSpace> = {};
        res.data.forEach(s => {
          map[s.id] = s;
          fetchSpaceReviews(s.id);
        });
        setSpacesMap(prev => ({ ...prev, ...map }));
      })
      .catch(err => console.error("Failed to fetch owner spaces", err));
  };

  const fetchSpaceReviews = (spaceId: string) => {
    apiClient.get<any[]>(`/reviews/parking-space/${spaceId}`)
      .then(revRes => {
        const revs = revRes.data || [];
        if (revs.length > 0) {
          const avg = revs.reduce((sum: number, r: any) => sum + r.rating, 0) / revs.length;
          setReviewsMap(prev => ({ ...prev, [spaceId]: { rating: avg, count: revs.length } }));
        }
      })
      .catch(() => {});
  };

  const handleAction = (id: string, action: 'checkin' | 'checkout') => {
    apiClient.post(`/reservations/${id}/${action}`)
      .then(() => {
        if (backendUserId) fetchData(backendUserId);
      })
      .catch(err => console.error(`Action ${action} failed`, err));
  };

  const handleOpenSpaceModal = (spaceId: string) => {
    const space = spacesMap[spaceId];
    if (space) {
      setSelectedSpaceForModal(space);
    } else {
      // Fallback create minimal space info
      setSelectedSpaceForModal({
        id: spaceId,
        title: `Space #${spaceId.substring(0, 8)}`,
        address: 'Loading space details...'
      });
      // Fetch details asynchronously
      apiClient.get<ParkingSpace>(`/parking-spaces/${spaceId}`)
        .then(res => setSelectedSpaceForModal(res.data))
        .catch(() => {});
    }
  };

  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'CONFIRMED': return <Badge variant="blue">CONFIRMED</Badge>;
      case 'ACTIVE': return <Badge variant="emerald">ACTIVE</Badge>;
      case 'COMPLETED': return <Badge variant="secondary">COMPLETED</Badge>;
      case 'CANCELLED': return <Badge variant="destructive">CANCELLED</Badge>;
      case 'PENDING_PAYMENT': return <Badge variant="amber">PENDING</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  const filteredReservations = useMemo(() => {
    return reservations.filter(res => {
      const space = spacesMap[res.parkingSpaceId];
      const spaceTitle = space?.title || '';
      const spaceAddress = space?.address || '';

      const matchesSearch = 
        res.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        res.parkingSpaceId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        spaceTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
        spaceAddress.toLowerCase().includes(searchQuery.toLowerCase()) ||
        res.renterId.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus = statusFilter === 'ALL' || res.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [reservations, spacesMap, searchQuery, statusFilter]);

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 border-b border-gray-200 pb-6">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight flex items-center">
            <Calendar className="mr-3 text-emerald-600" size={30} />
            Host Reservations & Bookings
          </h2>
          <p className="text-gray-500 mt-1 ml-10 text-sm">
            Manage incoming bookings, verify arrivals, and review complete space history and ratings.
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-5 rounded-2xl shadow-2xs border border-gray-200/90 flex flex-col md:flex-row gap-4 items-center">
        <div className="flex-1 w-full">
          <Input 
            placeholder="Search by space name, address, booking ID or renter..." 
            value={searchQuery} 
            onChange={e => setSearchQuery(e.target.value)} 
            startIcon={<SearchIcon size={18} />}
          />
        </div>
        <div className="w-full md:w-64">
          <Select 
            value={statusFilter} 
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="ACTIVE">Active (Parked)</option>
            <option value="COMPLETED">Completed</option>
            <option value="PENDING_PAYMENT">Pending</option>
            <option value="CANCELLED">Cancelled</option>
          </Select>
        </div>
      </div>

      {/* Job Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredReservations.map(res => {
          const space = spacesMap[res.parkingSpaceId];
          const reviewsData = reviewsMap[res.parkingSpaceId];
          const amenities = space ? parseAmenities(space.features) : [];

          return (
            <motion.div 
              key={res.id} 
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="bg-white rounded-2xl shadow-2xs border border-gray-200/90 hover:shadow-md hover:border-emerald-300 transition-all flex flex-col overflow-hidden group"
            >
              
              {/* Card Header */}
              <div className={`px-5 py-3 border-b flex justify-between items-center ${
                res.status === 'ACTIVE' ? 'bg-emerald-50/70 border-emerald-100' : 
                res.status === 'CONFIRMED' ? 'bg-blue-50/70 border-blue-100' : 'bg-gray-50/70 border-gray-100'
              }`}>
                <div className="font-mono text-xs font-bold text-gray-600 tracking-wider">
                  BOOKING #{res.id.substring(0, 8)}
                </div>
                {getStatusBadge(res.status)}
              </div>

              {/* Card Body */}
              <div className="p-5 flex-1 flex flex-col">
                
                {/* Space Title & Space Type */}
                <div className="flex items-start gap-3 mb-3">
                  <div className="bg-emerald-50 text-emerald-700 p-2.5 rounded-xl shrink-0 mt-0.5">
                    <Building size={20} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-1.5">
                      <button 
                        onClick={() => handleOpenSpaceModal(res.parkingSpaceId)}
                        className="text-left font-bold text-base text-gray-900 group-hover:text-emerald-700 transition-colors leading-snug line-clamp-1 hover:underline"
                        title="Click to view space history and reviews"
                      >
                        {space?.title || `Space #${res.parkingSpaceId.substring(0, 8)}`}
                      </button>
                      {space?.type && (
                        <span className="text-[10px] font-extrabold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded uppercase tracking-wider shrink-0 border border-emerald-200">
                          {space.type}
                        </span>
                      )}
                    </div>
                    
                    <p className="text-xs text-gray-500 flex items-center gap-1 line-clamp-1 mt-1">
                      <MapPin size={12} className="text-emerald-600 shrink-0" />
                      <span>{space?.address || "Address pending..."}</span>
                    </p>
                  </div>
                </div>

                {/* Ratings & Space History Inherited Trigger */}
                <div className="flex items-center justify-between mb-3.5 px-3 py-2 bg-gray-50 rounded-xl border border-gray-100">
                  <div className="flex items-center gap-1.5">
                    <Star size={13} className="text-amber-400 fill-amber-400" />
                    <span className="text-xs font-bold text-gray-800">
                      {reviewsData?.count ? `${reviewsData.rating.toFixed(1)} (${reviewsData.count})` : 'New Space'}
                    </span>
                  </div>

                  <button
                    onClick={() => handleOpenSpaceModal(res.parkingSpaceId)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-800 bg-white hover:bg-emerald-50 px-2.5 py-1 rounded-lg transition-colors border border-emerald-200 shadow-xs"
                    title="View past bookings, upcoming bookings, and reviews for this space"
                  >
                    <History size={12} className="text-emerald-600" />
                    <span>Space History & Reviews</span>
                  </button>
                </div>

                {/* Amenities Badges Preview */}
                {amenities.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-3.5">
                    {amenities.slice(0, 3).map(a => (
                      <AmenityBadge key={a} name={a} size="sm" variant="gray" />
                    ))}
                    {amenities.length > 3 && (
                      <span className="text-[10px] font-semibold text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded border border-gray-200">
                        +{amenities.length - 3}
                      </span>
                    )}
                  </div>
                )}

                {/* Renter Info */}
                <div className="mb-4 text-xs text-gray-500 flex items-center gap-1.5">
                  <User size={13} className="text-gray-400" />
                  <span>Renter ID: <span className="font-semibold text-gray-700 font-mono">{res.renterId.substring(0, 8)}</span></span>
                </div>

                {/* Booking Schedule Times */}
                <div className="grid grid-cols-2 gap-3 mb-5 p-3.5 bg-gray-50 rounded-xl border border-gray-100">
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Start Time</p>
                    <p className="text-xs font-semibold text-gray-800">{new Date(res.startTime).toLocaleDateString()}</p>
                    <p className="text-xs text-gray-500 font-mono">{new Date(res.startTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">End Time</p>
                    <p className="text-xs font-semibold text-gray-800">{new Date(res.endTime).toLocaleDateString()}</p>
                    <p className="text-xs text-gray-500 font-mono">{new Date(res.endTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                  </div>
                </div>

                {/* Footer with Payout and Actions */}
                <div className="flex justify-between items-end mt-auto pt-4 border-t border-gray-100">
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Net Payout</p>
                    <p className="text-xl font-black text-gray-900 flex items-center">
                      <DollarSign size={18} className="text-emerald-500 -mr-0.5" />
                      {(res.amount * 0.8).toFixed(2)}
                    </p>
                  </div>
                  
                  <div className="flex gap-2">
                    {(res.status === 'CONFIRMED' || res.status === 'ACTIVE' || res.status === 'COMPLETED') && (
                      <Button 
                        variant="secondary"
                        size="sm"
                        onClick={() => setActiveChatResId(res.id)} 
                        title="Message Renter"
                      >
                        <MessageCircle size={15} />
                      </Button>
                    )}
                    {res.status === 'CONFIRMED' && (
                      <Button 
                        variant="emerald"
                        size="sm"
                        onClick={() => handleAction(res.id, 'checkin')} 
                        title="Mark Renter as Arrived"
                      >
                        <QrCode size={14} className="mr-1.5" /> Arrived
                      </Button>
                    )}
                    {res.status === 'ACTIVE' && (
                      <Button 
                        variant="destructive"
                        size="sm"
                        onClick={() => handleAction(res.id, 'checkout')} 
                      >
                        <ArrowRight size={14} className="mr-1.5" /> Checkout
                      </Button>
                    )}
                  </div>
                </div>

              </div>
            </motion.div>
          );
        })}

        {filteredReservations.length === 0 && (
          <div className="col-span-full bg-white border border-dashed border-gray-300 p-16 text-center rounded-2xl shadow-sm">
            <div className="mx-auto w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
              <Calendar className="text-gray-400" size={32} />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-1">No bookings found</h3>
            <p className="text-gray-500 font-medium text-sm">Try adjusting your filters or wait for a new reservation.</p>
          </div>
        )}
      </div>

      {/* Inherited Space Details Mini Page Modal (Past Bookings, Future Bookings, Reviews) */}
      <SpaceDetailsModal
        space={selectedSpaceForModal}
        isOpen={selectedSpaceForModal !== null}
        onClose={() => setSelectedSpaceForModal(null)}
      />

      {/* Live Chat Box */}
      <ChatBox 
        isOpen={activeChatResId !== null} 
        reservationId={activeChatResId || ''} 
        onClose={() => setActiveChatResId(null)} 
      />
    </div>
  );
};
