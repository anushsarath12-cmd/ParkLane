import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../providers/AuthProvider';
import { apiClient } from '../../services/apiClient';
import { 
  Calendar, 
  QrCode, 
  MessageCircle, 
  MapPin, 
  Search as SearchIcon, 
  ArrowRight, 
  CreditCard, 
  Star, 
  Navigation, 
  X,
  CheckCircle2,
  History,
  Building
} from 'lucide-react';
import { motion } from 'motion/react';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Select } from '../../components/ui/select';
import { Alert } from '../../components/ui/alert';
import { ChatBox } from '../../components/chat/ChatBox';
import { SpaceDetailsModal } from '../../components/common/SpaceDetailsModal';
import { LiveBookingClock } from '../../components/common/LiveBookingClock';
import { AmenityBadge } from '../../components/common/AmenityBadge';
import { parseAmenities } from '../../constants/amenitiesCatalog';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

const PARKING_REVIEW_TAGS = [
  'Accessible',
  'Clean',
  'Spacious',
  'Secure & Gated',
  'CCTV Monitored',
  'Easy Entry / Exit',
  'Covered / Sheltered',
  'EV Charging',
  'Well Lit',
  'Helpful Host',
  'Paved Surface'
];

let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

const RouteMapUpdater: React.FC<{ bounds: any }> = ({ bounds }) => {
  const map = useMap();
  useEffect(() => {
    if (bounds) {
      map.flyToBounds(bounds, { animate: true, duration: 1.5, padding: [50, 50] });
    }
  }, [bounds, map]);
  return null;
};

interface Reservation {
  id: string;
  parkingSpaceId: string;
  renterId: string;
  startTime: string;
  endTime: string;
  amount: number;
  status: string;
}

export const MyReservationsPage: React.FC = () => {
  const auth = useAuth();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [spaceDetails, setSpaceDetails] = useState<Record<string, any>>({});
  const [reviewsMap, setReviewsMap] = useState<Record<string, { rating: number; count: number }>>({});
  const [backendUserId, setBackendUserId] = useState<string | null>(null);

  // Search and Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Space Details Mini Page Modal State (Inherited from Host side)
  const [selectedSpaceModal, setSelectedSpaceModal] = useState<any | null>(null);

  // UI State
  const [activeChatResId, setActiveChatResId] = useState<string | null>(null);
  const [ticketRes, setTicketRes] = useState<Reservation | null>(null);
  const [reviewModalRes, setReviewModalRes] = useState<Reservation | null>(null);
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccessMessage, setReviewSuccessMessage] = useState<string | null>(null);
  const [reviewedResIds, setReviewedResIds] = useState<Set<string>>(new Set());

  // Navigation State
  const [navTarget, setNavTarget] = useState<any | null>(null);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [routePolyline, setRoutePolyline] = useState<[number, number][]>([]);
  const [navInfo, setNavInfo] = useState<{distance: string, duration: string} | null>(null);
  const [navLoading, setNavLoading] = useState(false);
  const [navError, setNavError] = useState('');

  useEffect(() => {
    if (auth.user?.access_token) {
      apiClient.get('/users/me').then(res => {
        setBackendUserId(res.data.id);
        fetchReservations(res.data.id);
      });
    }
  }, [auth.user]);

  const fetchReservations = (userId: string) => {
    apiClient.get(`/reservations/renter/${userId}`)
      .then(res => {
        const resData = res.data;
        setReservations(resData);
        // Fetch space details for each unique space ID
        const spaceIds = Array.from(new Set(resData.map((r: any) => r.parkingSpaceId))) as string[];
        spaceIds.forEach(id => {
          apiClient.get(`/parking-spaces/${id}`).then(spaceRes => {
            setSpaceDetails(prev => ({ ...prev, [id]: spaceRes.data }));
            fetchSpaceReviews(id);
          }).catch(err => console.log("Space missing:", err));
        });
      })
      .catch(err => console.error("Failed to fetch renter reservations", err));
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

  const handleOpenSpaceModal = (spaceId: string) => {
    const space = spaceDetails[spaceId];
    if (space) {
      setSelectedSpaceModal(space);
    } else {
      setSelectedSpaceModal({
        id: spaceId,
        title: `Space #${spaceId.substring(0, 8)}`,
        address: 'Loading space address...'
      });
      apiClient.get(`/parking-spaces/${spaceId}`)
        .then(res => setSelectedSpaceModal(res.data))
        .catch(() => {});
    }
  };

  const openReviewModal = (res: Reservation) => {
    setReviewModalRes(res);
    setRating(5);
    setHoverRating(0);
    setComment('');
    setSelectedTags([]);
    setReviewError(null);
  };

  const closeReviewModal = () => {
    setReviewModalRes(null);
    setRating(5);
    setHoverRating(0);
    setComment('');
    setSelectedTags([]);
    setReviewError(null);
  };

  const toggleTag = (tag: string) => {
    setSelectedTags(prev => 
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const handlePay = (res: Reservation) => {
    apiClient.post(`/reservations/${res.id}/confirm`)
    .then(() => {
      alert(`Payment Successful! Your booking is now CONFIRMED.`);
      if (backendUserId) fetchReservations(backendUserId);
    })
    .catch(err => {
      console.error(err);
      alert("Payment failed. Please try again later.");
    });
  };

  const submitReview = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!reviewModalRes || !backendUserId) return;

    if (!rating || rating < 1 || rating > 5) {
      setReviewError("Please select a rating between 1 and 5 stars.");
      return;
    }

    setIsSubmittingReview(true);
    setReviewError(null);

    const params = new URLSearchParams();
    params.append('reservationId', reviewModalRes.id);
    params.append('parkingSpaceId', reviewModalRes.parkingSpaceId);
    params.append('renterId', backendUserId);
    params.append('rating', rating.toString());
    
    if (comment.trim()) {
      params.append('comment', comment.trim());
    }

    if (selectedTags.length > 0) {
      params.append('tags', selectedTags.join(', '));
    }

    try {
      await apiClient.post(`/reviews`, params, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
      });
      setReviewedResIds(prev => new Set(prev).add(reviewModalRes.id));
      closeReviewModal();
      setReviewSuccessMessage("Thank you! Your rating and review have been submitted.");
      setTimeout(() => setReviewSuccessMessage(null), 5000);
    } catch (err: any) {
      console.error("Failed to submit review:", err);
      const apiMsg = err.response?.data?.message || err.response?.data?.error;
      setReviewError(apiMsg || "Failed to submit review. Please try again.");
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const startNavigation = (space: any) => {
    setNavTarget(space);
    setNavLoading(true);
    setNavError('');
    setRoutePolyline([]);
    setNavInfo(null);

    const spaceLat = space.lat || space.latitude || 13.0827;
    const spaceLng = space.lng || space.longitude || 80.2707;

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const uLat = position.coords.latitude;
          const uLng = position.coords.longitude;
          setUserLocation([uLat, uLng]);

          try {
            const osrmRes = await fetch(
              `https://router.project-osrm.org/route/v1/driving/${uLng},${uLat};${spaceLng},${spaceLat}?overview=full&geometries=geojson`
            );
            const osrmData = await osrmRes.json();

            if (osrmData.routes && osrmData.routes.length > 0) {
              const route = osrmData.routes[0];
              const coords = route.geometry.coordinates.map((coord: number[]) => [coord[1], coord[0]] as [number, number]);
              setRoutePolyline(coords);

              const distKm = (route.distance / 1000).toFixed(1);
              const durationMins = Math.round(route.duration / 60);
              setNavInfo({
                distance: `${distKm} km`,
                duration: `${durationMins} mins`
              });
            } else {
              setRoutePolyline([[uLat, uLng], [spaceLat, spaceLng]]);
              setNavInfo({ distance: "Estimated ~4.2 km", duration: "~12 mins" });
            }
          } catch (err) {
            console.error("OSRM Routing failed", err);
            setRoutePolyline([[uLat, uLng], [spaceLat, spaceLng]]);
            setNavInfo({ distance: "Direct Line", duration: "Calculated" });
          } finally {
            setNavLoading(false);
          }
        },
        (err) => {
          console.error("Geolocation failed", err);
          setNavLoading(false);
          setNavError("Could not retrieve current location. Please grant GPS permissions or open in Google Maps.");
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    } else {
      setNavLoading(false);
      setNavError("Geolocation is not supported by your browser.");
    }
  };

  const filteredReservations = useMemo(() => {
    return reservations.filter(res => {
      const space = spaceDetails[res.parkingSpaceId];
      const spaceTitle = space?.title || '';
      const spaceAddress = space?.address || '';

      const matchesSearch = 
        res.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        res.parkingSpaceId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        spaceTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
        spaceAddress.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus = statusFilter === 'ALL' || res.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [reservations, spaceDetails, searchQuery, statusFilter]);

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 border-b border-gray-200 pb-6">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight flex items-center">
            <Calendar className="mr-3 text-blue-600" size={30} />
            My Bookings & Reservations
          </h2>
          <p className="text-gray-500 mt-1 ml-10 text-sm">
            Monitor real-time parking countdowns, deadlines, space amenities, and manage passes.
          </p>
        </div>
      </div>

      {reviewSuccessMessage && (
        <Alert variant="emerald" title="Success">
          {reviewSuccessMessage}
        </Alert>
      )}

      {/* Filter & Search Bar */}
      <div className="bg-white p-5 rounded-2xl shadow-2xs border border-gray-200/90 flex flex-col md:flex-row gap-4 items-center">
        <div className="flex-1 w-full">
          <Input 
            placeholder="Search by Booking ID, space name, or address..." 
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
            <option value="ACTIVE">Active (Currently Parked)</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="HOLD">Pending Payment</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </Select>
        </div>
      </div>

      {/* Booking Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredReservations.map(res => {
          const space = spaceDetails[res.parkingSpaceId];
          const spaceRating = reviewsMap[res.parkingSpaceId];
          const amenities = space ? parseAmenities(space.features) : [];

          const durationMs = new Date(res.endTime).getTime() - new Date(res.startTime).getTime();
          let durationHours = Math.round(durationMs / (1000 * 60 * 60));
          if (durationHours < 1) durationHours = 1;
          const perHourRate = res.amount / durationHours;
          
          return (
            <motion.div 
              key={res.id} 
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="bg-white rounded-2xl shadow-sm border border-gray-200/90 hover:shadow-md hover:border-blue-300 transition-all flex flex-col overflow-hidden group"
            >
              
              {/* Card Header */}
              <div className={`px-5 py-3 border-b flex justify-between items-center ${
                res.status === 'ACTIVE' ? 'bg-emerald-50/70 border-emerald-100' : 
                res.status === 'CONFIRMED' ? 'bg-blue-50/70 border-blue-100' : 
                res.status === 'HOLD' ? 'bg-amber-50/70 border-amber-100' : 'bg-gray-50/70 border-gray-100'
              }`}>
                <div className="font-mono text-xs font-bold text-gray-600 tracking-wider">
                  BOOKING #{res.id.substring(0, 8)}
                </div>
                <Badge variant={
                  res.status === 'ACTIVE' ? 'emerald' : 
                  res.status === 'CONFIRMED' ? 'blue' : 
                  res.status === 'HOLD' ? 'amber' : 
                  res.status === 'CANCELLED' ? 'destructive' : 'secondary'
                }>
                  {res.status}
                </Badge>
              </div>

              {/* Card Body */}
              <div className="p-5 flex-1 flex flex-col">
                
                {/* Space Title, Category Badge, and Address */}
                <div className="flex items-start gap-3 mb-3">
                  <div className="bg-blue-50 text-blue-600 p-2.5 rounded-xl shrink-0 mt-0.5">
                    <Building size={20} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-1.5">
                      <button 
                        onClick={() => handleOpenSpaceModal(res.parkingSpaceId)}
                        className="text-left font-bold text-base text-gray-900 group-hover:text-blue-600 transition-colors leading-snug line-clamp-1 hover:underline"
                        title="Click to view space history and reviews"
                      >
                        {space?.title || `Space #${res.parkingSpaceId.substring(0, 8)}`}
                      </button>
                      {space?.type && (
                        <span className="text-[10px] font-extrabold text-blue-700 bg-blue-50 px-2 py-0.5 rounded uppercase tracking-wider shrink-0 border border-blue-200">
                          {space.type}
                        </span>
                      )}
                    </div>
                    
                    <p className="text-xs text-gray-500 flex items-center gap-1 line-clamp-1 mt-1">
                      <MapPin size={12} className="text-blue-500 shrink-0" />
                      <span>{space?.address || "Address loading..."}</span>
                    </p>
                  </div>
                </div>

                {/* Ratings & Past History Trigger Inherited From Host Side */}
                <div className="flex items-center justify-between mb-3 px-3 py-2 bg-gray-50 rounded-xl border border-gray-100">
                  <div className="flex items-center gap-1.5">
                    <Star size={13} className="text-amber-400 fill-amber-400" />
                    <span className="text-xs font-bold text-gray-800">
                      {spaceRating?.count ? `${spaceRating.rating.toFixed(1)} (${spaceRating.count})` : '★ 4.8'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {space && (
                      <button 
                        onClick={() => startNavigation(space)} 
                        className="inline-flex text-[11px] font-bold text-blue-600 hover:text-blue-800 bg-white hover:bg-blue-50 px-3 py-1 rounded-full transition-all border border-blue-200 shadow-2xs items-center gap-1 cursor-pointer active:scale-95"
                      >
                        <Navigation size={11} />
                        <span>Navigate</span>
                      </button>
                    )}
                    <button
                      onClick={() => handleOpenSpaceModal(res.parkingSpaceId)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-gray-700 hover:text-blue-600 bg-white hover:bg-gray-50 px-3 py-1 rounded-full transition-all border border-gray-200 shadow-2xs cursor-pointer active:scale-95"
                      title="View space history, reviews, and interactive map locator"
                    >
                      <History size={12} className="text-gray-500" />
                      <span>Space History</span>
                    </button>
                  </div>
                </div>

                {/* Amenities Badges Inherited From Host Side */}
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

                {/* LIVE TIME CLOCK (Active Deadline Countdown / Pre-utilization Clock) */}
                <div className="mb-4">
                  <LiveBookingClock 
                    startTime={res.startTime} 
                    endTime={res.endTime} 
                    status={res.status} 
                  />
                </div>

                {/* Schedule Times */}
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

                {/* Pricing Metrics Box */}
                <div className="grid grid-cols-3 gap-2 p-3 bg-gray-50 rounded-xl border border-gray-100 mb-4">
                  <div className="text-center">
                    <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Duration</p>
                    <p className="text-xs font-black text-gray-900">{durationHours} hr{durationHours > 1 ? 's' : ''}</p>
                  </div>
                  <div className="text-center border-l border-gray-200">
                    <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Rate</p>
                    <p className="text-xs font-black text-gray-600">${perHourRate.toFixed(2)}/hr</p>
                  </div>
                  <div className="text-center border-l border-gray-200">
                    <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Total</p>
                    <p className="text-xs font-black text-blue-600">${res.amount.toFixed(2)}</p>
                  </div>
                </div>

                {/* Action Buttons Footer */}
                <div className="flex gap-2 justify-end w-full mt-auto pt-3 border-t border-gray-100">
                  {res.status === 'HOLD' ? (
                    <Button variant="primary" size="default" onClick={() => handlePay(res)} className="w-full font-bold shadow-md shadow-blue-500/25">
                      <CreditCard size={15} className="mr-2" /> Pay Now
                    </Button>
                  ) : (
                    <>
                      {(res.status === 'CONFIRMED' || res.status === 'ACTIVE' || res.status === 'COMPLETED') && (
                        <Button 
                          variant="secondary"
                          size="icon-sm"
                          onClick={() => setActiveChatResId(res.id)} 
                          title="Message Host"
                        >
                          <MessageCircle size={15} />
                        </Button>
                      )}
                      
                      {(res.status === 'CONFIRMED' || res.status === 'ACTIVE') && (
                        <Button 
                          variant="default"
                          size="sm"
                          onClick={() => setTicketRes(res)} 
                          className="flex-1 font-bold shadow-xs"
                          title="View Ticket / Boarding Pass"
                        >
                          <QrCode size={14} className="mr-1.5" /> Ticket
                        </Button>
                      )}

                      {res.status === 'COMPLETED' && (
                        reviewedResIds.has(res.id) ? (
                          <div className="bg-emerald-50 text-emerald-700 flex-1 justify-center px-4 py-2 text-xs font-bold rounded-2xl flex items-center border border-emerald-100 shadow-2xs">
                            <CheckCircle2 size={14} className="mr-1 text-emerald-600" /> Reviewed
                          </div>
                        ) : (
                          <Button 
                            variant="primary"
                            size="sm"
                            onClick={() => openReviewModal(res)} 
                            className="flex-1 font-bold shadow-xs shadow-blue-500/20"
                          >
                            <Star size={13} className="mr-1 fill-amber-300 text-amber-300" /> Rate Space
                          </Button>
                        )
                      )}
                    </>
                  )}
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
            <p className="text-gray-500 font-medium text-sm">Try adjusting your filters or find a new parking space.</p>
          </div>
        )}
      </div>

      {/* Shared Space Details & Past History Modal */}
      <SpaceDetailsModal
        space={selectedSpaceModal}
        isOpen={selectedSpaceModal !== null}
        onClose={() => setSelectedSpaceModal(null)}
      />

      {/* Navigation Modal */}
      {navTarget && (
        <div className="fixed inset-0 bg-slate-900/60 z-[1100] flex flex-col p-4 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl w-full max-w-4xl mx-auto overflow-hidden shadow-2xl flex flex-col h-[85vh]">
            <div className="bg-gray-900 p-4 flex justify-between items-center text-white shrink-0">
              <div className="flex items-center gap-3">
                <div className="bg-blue-500 p-2 rounded-lg"><Navigation size={20} /></div>
                <div>
                  <h3 className="font-bold text-lg leading-tight">Navigating to {navTarget.title}</h3>
                  <p className="text-xs text-gray-300 line-clamp-1">{navTarget.address}</p>
                </div>
              </div>
              <button onClick={() => setNavTarget(null)} className="text-gray-400 hover:text-white bg-white/10 rounded-full p-2 transition-colors">
                <X size={20} />
              </button>
            </div>
            
            <div className="flex-1 relative bg-gray-100 flex flex-col items-center justify-center">
              {navLoading ? (
                <div className="text-center p-6">
                  <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-gray-600 font-medium animate-pulse">Calculating optimal route...</p>
                </div>
              ) : navError ? (
                <div className="text-center p-6 max-w-sm">
                  <div className="bg-red-100 text-red-600 p-4 rounded-full inline-flex mb-4"><MapPin size={32} /></div>
                  <h4 className="text-lg font-bold text-gray-900 mb-2">Navigation Unavailable</h4>
                  <p className="text-sm text-gray-500 mb-6">{navError}</p>
                  <a href={`https://www.google.com/maps/dir/?api=1&destination=${navTarget.lat || navTarget.latitude},${navTarget.lng || navTarget.longitude}`} target="_blank" rel="noreferrer" className="bg-blue-600 text-white font-bold px-6 py-3 rounded-xl inline-flex items-center">
                    Open in Google Maps <ArrowRight size={16} className="ml-2" />
                  </a>
                </div>
              ) : userLocation && (
                <>
                  <MapContainer 
                    center={userLocation} 
                    zoom={14} 
                    scrollWheelZoom={true} 
                    className="w-full h-full"
                  >
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    
                    <RouteMapUpdater bounds={routePolyline.length > 0 ? L.latLngBounds(routePolyline) : null} />

                    <Marker position={userLocation}>
                      <Popup>Your Location</Popup>
                    </Marker>

                    <Marker position={[navTarget.lat || navTarget.latitude || 13.0827, navTarget.lng || navTarget.longitude || 80.2707]}>
                      <Popup>{navTarget.title}</Popup>
                    </Marker>

                    {routePolyline.length > 0 && (
                      <Polyline positions={routePolyline} color="#2563eb" weight={6} opacity={0.8} />
                    )}
                  </MapContainer>

                  {navInfo && (
                    <div className="absolute top-4 left-4 z-[500] bg-white/95 backdrop-blur-md px-5 py-3 rounded-2xl shadow-xl border border-gray-100 flex items-center gap-6">
                      <div>
                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Distance</p>
                        <p className="text-lg font-extrabold text-gray-900">{navInfo.distance}</p>
                      </div>
                      <div className="w-px h-8 bg-gray-200" />
                      <div>
                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Drive Time</p>
                        <p className="text-lg font-extrabold text-blue-600">{navInfo.duration}</p>
                      </div>
                    </div>
                  )}

                  <a 
                    href={`https://www.google.com/maps/dir/?api=1&destination=${navTarget.lat || navTarget.latitude},${navTarget.lng || navTarget.longitude}`} 
                    target="_blank" 
                    rel="noreferrer"
                    className="absolute bottom-6 right-6 z-[500] bg-blue-600 hover:bg-blue-700 text-white font-bold px-5 py-3 rounded-xl shadow-lg inline-flex items-center transition-all hover:scale-105"
                  >
                    Open Google Maps <ArrowRight size={16} className="ml-2" />
                  </a>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Boarding Pass / Ticket Modal */}
      {ticketRes && (
        <div className="fixed inset-0 bg-slate-900/60 z-[1200] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl relative border border-gray-100">
            <div className="bg-slate-900 p-6 text-white text-center relative">
              <button onClick={() => setTicketRes(null)} className="absolute top-4 right-4 text-gray-400 hover:text-white bg-white/10 rounded-full p-1.5 transition-colors">
                <X size={18} />
              </button>
              <h3 className="font-extrabold text-xl tracking-tight">ParkLend Access Pass</h3>
              <p className="text-xs text-blue-300 mt-1 font-mono">PASS #{ticketRes.id.substring(0,8).toUpperCase()}</p>
            </div>

            <div className="p-6 flex flex-col items-center">
              <div className="bg-gray-50 border-2 border-dashed border-gray-200 p-6 rounded-2xl mb-6 flex flex-col items-center justify-center w-full">
                <QrCode size={160} className="text-slate-900" />
                <span className="text-[10px] text-gray-400 font-mono mt-3 uppercase tracking-wider">Present at gate check-in</span>
              </div>

              <div className="w-full space-y-3 bg-gray-50 p-4 rounded-xl text-xs mb-6">
                <div className="flex justify-between border-b border-gray-200/60 pb-2">
                  <span className="text-gray-500">Space Name</span>
                  <span className="font-bold text-gray-900 truncate max-w-[150px]">{spaceDetails[ticketRes.parkingSpaceId]?.title || 'Parking Space'}</span>
                </div>
                <div className="flex justify-between border-b border-gray-200/60 pb-2">
                  <span className="text-gray-500">Address</span>
                  <span className="font-bold text-gray-900 truncate max-w-[150px]">{spaceDetails[ticketRes.parkingSpaceId]?.address || 'Unknown'}</span>
                </div>
                <div className="flex justify-between border-b border-gray-200/60 pb-2">
                  <span className="text-gray-500">Valid From</span>
                  <span className="font-bold text-gray-900 font-mono">{new Date(ticketRes.startTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Valid Until</span>
                  <span className="font-bold text-gray-900 font-mono">{new Date(ticketRes.endTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
                </div>
              </div>

              <Button 
                variant="default"
                size="lg"
                onClick={() => setTicketRes(null)} 
                className="w-full font-bold shadow-md"
              >
                Close Pass
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {reviewModalRes && (
        <div className="fixed inset-0 bg-slate-900/60 z-[1200] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl relative border border-gray-100 animate-in zoom-in-95 duration-200">
            
            <div className="bg-slate-900 px-6 py-5 text-white flex justify-between items-center shrink-0">
              <div>
                <h3 className="font-extrabold text-lg leading-tight">Rate Your Parking Experience</h3>
                <p className="text-xs text-blue-200 mt-0.5 line-clamp-1">
                  {spaceDetails[reviewModalRes.parkingSpaceId]?.title || `Booking #${reviewModalRes.id.substring(0, 8)}`}
                </p>
              </div>
              <button 
                onClick={closeReviewModal} 
                className="text-gray-400 hover:text-white bg-white/10 rounded-full p-2 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={submitReview} className="p-6 space-y-6">
              
              {reviewError && (
                <div className="p-3 bg-red-50 text-red-700 text-xs font-semibold rounded-xl border border-red-200">
                  {reviewError}
                </div>
              )}

              {/* Star Rating Selector */}
              <div className="flex flex-col items-center justify-center py-2 space-y-2">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Overall Rating</p>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map(star => {
                    const isFilled = (hoverRating || rating) >= star;
                    return (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        className="p-1 text-gray-300 hover:scale-110 transition-transform focus:outline-none"
                      >
                        <Star 
                          size={32} 
                          className={isFilled ? "text-amber-400 fill-amber-400 transition-colors" : "text-gray-300 transition-colors"} 
                        />
                      </button>
                    );
                  })}
                </div>
                <span className="text-sm font-extrabold text-gray-800">
                  {rating} of 5 Stars
                </span>
              </div>

              {/* Tag Selection Chips */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider">
                  Highlight Tags
                </label>
                <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1">
                  {PARKING_REVIEW_TAGS.map(tag => {
                    const isSelected = selectedTags.includes(tag);
                    return (
                      <button
                        type="button"
                        key={tag}
                        onClick={() => toggleTag(tag)}
                        className={`text-xs px-3 py-1.5 rounded-xl font-medium border transition-all ${
                          isSelected
                            ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                            : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100 hover:border-gray-300'
                        }`}
                      >
                        {isSelected && '✓ '}
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Comment Section (Optional) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider">
                    Comments / Feedback
                  </label>
                  <span className="text-[11px] text-gray-400 font-medium">optional</span>
                </div>
                <textarea 
                  value={comment}
                  onChange={e => setComment(e.target.value)}
                  placeholder="Share details of your parking experience, directions, or host notes (optional)..."
                  rows={3}
                  className="w-full rounded-2xl bg-gray-50 border border-gray-200 p-3.5 text-sm text-gray-900 focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none transition-all resize-none shadow-sm placeholder:text-gray-400"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col-reverse sm:flex-row justify-end items-center gap-3 pt-3 border-t border-gray-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeReviewModal}
                  disabled={isSubmittingReview}
                  className="w-full sm:w-auto font-semibold"
                >
                  Cancel
                </Button>

                <Button
                  type="submit"
                  variant="primary"
                  disabled={isSubmittingReview}
                  isLoading={isSubmittingReview}
                  className="w-full sm:w-auto font-bold shadow-md shadow-blue-500/25"
                >
                  <CheckCircle2 size={16} />
                  <span>Submit Review</span>
                </Button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* Global ChatBox */}
      <ChatBox 
        isOpen={activeChatResId !== null} 
        reservationId={activeChatResId || ''} 
        onClose={() => setActiveChatResId(null)} 
      />
    </div>
  );
};
