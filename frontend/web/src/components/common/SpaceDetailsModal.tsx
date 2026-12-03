import React, { useState, useEffect } from 'react';
import { apiClient } from '../../services/apiClient';
import { 
  MapPin, 
  X, 
  Calendar, 
  Clock, 
  Star, 
  Tag, 
  Sparkles,
  Navigation,
  ExternalLink,
  Compass
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';
import { parseAmenities } from '../../constants/amenitiesCatalog';
import { AmenityBadge } from './AmenityBadge';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';

// Fix for default marker icons in React-Leaflet
let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});
L.Marker.prototype.options.icon = DefaultIcon;

// Helper to auto-recenter and invalidate map size inside modals
const MapRecenter: React.FC<{ center: [number, number] }> = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
      map.setView(center, 16);
    }, 150);
    return () => clearTimeout(timer);
  }, [center, map]);
  return null;
};

export interface ParkingSpaceInfo {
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

interface Reservation {
  id: string;
  parkingSpaceId: string;
  renterId: string;
  startTime: string;
  endTime: string;
  amount: number;
  status: string;
}

interface Review {
  id: string;
  parkingSpaceId: string;
  reservationId: string;
  renterId: string;
  rating: number;
  comment?: string;
  tags?: string;
  createdAt: string;
}

interface SpaceDetailsModalProps {
  space: ParkingSpaceInfo | null;
  isOpen: boolean;
  onClose: () => void;
}

export const SpaceDetailsModal: React.FC<SpaceDetailsModalProps> = ({ space, isOpen, onClose }) => {
  const [currentSpace, setCurrentSpace] = useState<ParkingSpaceInfo | null>(space);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showMapView, setShowMapView] = useState(false);

  useEffect(() => {
    setCurrentSpace(space);
    setShowMapView(false);

    if (isOpen && space?.id) {
      setIsLoading(true);

      // Fetch space details if lat/lng are missing
      if (space.latitude === undefined || space.longitude === undefined) {
        apiClient.get<ParkingSpaceInfo>(`/parking-spaces/${space.id}`)
          .then(res => {
            if (res.data) {
              setCurrentSpace(prev => ({ ...prev, ...res.data }));
            }
          })
          .catch(() => {});
      }

      // Fetch reservations and reviews
      Promise.all([
        apiClient.get<Reservation[]>(`/reservations/space/${space.id}`).catch(() => ({ data: [] })),
        apiClient.get<Review[]>(`/reviews/parking-space/${space.id}`).catch(() => ({ data: [] }))
      ]).then(([resResult, reviewResult]) => {
        setReservations(resResult.data || []);
        setReviews(reviewResult.data || []);
      }).finally(() => {
        setIsLoading(false);
      });
    } else {
      setReservations([]);
      setReviews([]);
    }
  }, [isOpen, space]);

  if (!isOpen || !currentSpace) return null;

  const now = new Date().getTime();

  const pastBookings = reservations
    .filter(r => new Date(r.endTime).getTime() <= now || r.status === 'COMPLETED')
    .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());

  const futureBookings = reservations
    .filter(r => new Date(r.endTime).getTime() > now && r.status !== 'COMPLETED' && r.status !== 'CANCELLED')
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  const avgRating = reviews.length > 0 
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : null;

  const modalAmenities = parseAmenities(currentSpace.features);

  // Safe coordinates with fallback
  const lat = currentSpace.latitude && !isNaN(currentSpace.latitude) ? currentSpace.latitude : 13.0827;
  const lng = currentSpace.longitude && !isNaN(currentSpace.longitude) ? currentSpace.longitude : 80.2707;
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

  return (
    <div className="fixed inset-0 bg-slate-900/60 z-[1200] flex items-center justify-center p-3 sm:p-6 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-3xl w-full max-w-6xl max-h-[92vh] overflow-hidden shadow-2xl border border-gray-100 flex flex-col">
        
        {/* Modal Header */}
        <div className="bg-slate-900 px-6 py-5 text-white flex justify-between items-center shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-600 rounded-xl">
              <MapPin size={22} className="text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold leading-tight">
                  {currentSpace.title || currentSpace.type || `Space #${currentSpace.id.substring(0, 8)}`}
                </h2>
                {currentSpace.type && (
                  <Badge variant="emerald" className="uppercase text-[10px]">
                    {currentSpace.type}
                  </Badge>
                )}
                {showMapView && (
                  <Badge variant="blue" className="uppercase text-[10px] gap-1">
                    <Compass size={11} /> Map View
                  </Badge>
                )}
              </div>
              <p className="text-xs text-gray-300 line-clamp-1 mt-0.5">
                {currentSpace.address || 'Address not provided'} &bull; ${(currentSpace.pricePerHour || 50).toFixed(2)}/hr
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {avgRating && (
              <div className="hidden sm:flex items-center gap-1.5 bg-amber-500/20 text-amber-300 border border-amber-500/30 px-3 py-1 rounded-xl text-xs font-bold">
                <Star size={14} className="fill-amber-400 text-amber-400" />
                <span>{avgRating} ({reviews.length})</span>
              </div>
            )}
            <button 
              onClick={onClose}
              className="text-gray-400 hover:text-white bg-white/10 rounded-full p-2 transition-colors"
              title="Close mini page"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Modal Amenities Strip */}
        <div className="bg-slate-800/90 px-6 py-2.5 border-b border-slate-700/80 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-gray-300 uppercase tracking-wider mr-1 flex items-center gap-1">
              <Sparkles size={13} className="text-emerald-400" /> Features & Amenities:
            </span>
            {modalAmenities.length === 0 ? (
              <span className="text-xs text-gray-400 italic">No amenities specified for this space</span>
            ) : (
              modalAmenities.map(a => (
                <AmenityBadge key={a} name={a} size="sm" variant="emerald" />
              ))
            )}
          </div>

          {/* Quick toggle tab in amenities bar */}
          <div className="flex items-center gap-1 bg-slate-900/80 p-0.5 rounded-lg border border-slate-700">
            <button
              onClick={() => setShowMapView(false)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all ${
                !showMapView 
                  ? 'bg-emerald-600 text-white shadow-xs' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Bookings & Reviews
            </button>
            <button
              onClick={() => setShowMapView(true)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all flex items-center gap-1 ${
                showMapView 
                  ? 'bg-blue-600 text-white shadow-xs' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Navigation size={11} />
              <span>Map View</span>
            </button>
          </div>
        </div>

        {/* Modal Content - EITHER Map View OR Side-by-side Bars */}
        <div className="flex-1 overflow-y-auto p-6 bg-gray-50 flex flex-col">
          {showMapView ? (
            /* =========================================================================
               MAP VIEW: Interactive Space Pin Locator
               ========================================================================= */
            <div className="h-[520px] w-full rounded-2xl overflow-hidden shadow-md border border-gray-200 relative flex flex-col">
              
              {/* Floating Space Information Card */}
              <div className="absolute top-4 left-4 z-[500] bg-white/95 backdrop-blur-md p-4 rounded-2xl shadow-xl max-w-sm border border-gray-200">
                <div className="flex items-center gap-2 mb-1.5">
                  <div className="p-1.5 bg-emerald-100 text-emerald-800 rounded-lg">
                    <MapPin size={16} />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-gray-900 leading-tight">
                      {currentSpace.title || 'Parking Location'}
                    </h4>
                    <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">
                      {currentSpace.type || 'Parking Space'}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-gray-600 mb-2 leading-relaxed">
                  {currentSpace.address}
                </p>

                <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-[11px]">
                  <span className="font-mono text-gray-500">
                    {lat.toFixed(5)}, {lng.toFixed(5)}
                  </span>
                  <a
                    href={googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-800 font-bold hover:underline"
                  >
                    <span>Google Maps</span>
                    <ExternalLink size={11} />
                  </a>
                </div>
              </div>

              {/* Interactive Map */}
              <div className="flex-1 w-full h-full relative">
                <MapContainer center={[lat, lng]} zoom={16} scrollWheelZoom={true} className="w-full h-full">
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <MapRecenter center={[lat, lng]} />
                  <Marker position={[lat, lng]}>
                    <Popup className="rounded-xl shadow-lg border-none p-0 overflow-hidden">
                      <div className="p-3 max-w-[220px]">
                        <h4 className="font-bold text-sm text-gray-900 mb-1">{currentSpace.title}</h4>
                        <p className="text-xs text-gray-600 mb-2">{currentSpace.address}</p>
                        <p className="text-xs font-bold text-emerald-700">
                          ${(currentSpace.pricePerHour || 50).toFixed(2)}/hr
                        </p>
                      </div>
                    </Popup>
                  </Marker>
                </MapContainer>
              </div>

            </div>
          ) : (
            /* =========================================================================
               SIDE BY SIDE BARS: Past Bookings, Upcoming Bookings, Reviews
               ========================================================================= */
            isLoading ? (
              <div className="py-20 text-center m-auto">
                <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                <p className="text-sm font-semibold text-gray-500">Loading space analytics, bookings, and reviews...</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                
                {/* BAR 1: Past Bookings */}
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-[500px]">
                  <div className="p-4 bg-gray-50/80 border-b border-gray-200 flex justify-between items-center shrink-0">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-blue-500"></div>
                      <h3 className="font-bold text-gray-900 text-sm">Past Bookings</h3>
                    </div>
                    <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2 py-0.5 rounded-full">
                      {pastBookings.length}
                    </span>
                  </div>

                  <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {pastBookings.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center p-6 text-gray-400">
                        <Clock size={36} className="mb-2 stroke-1" />
                        <p className="text-xs font-semibold">No past bookings yet</p>
                        <p className="text-[11px] text-gray-400 mt-0.5">Completed reservations will appear here.</p>
                      </div>
                    ) : (
                      pastBookings.map(b => (
                        <div key={b.id} className="p-3.5 bg-gray-50 rounded-xl border border-gray-200 text-xs space-y-2 hover:bg-gray-100/70 transition-colors">
                          <div className="flex justify-between items-start">
                            <span className="font-mono font-bold text-gray-700">#{b.id.substring(0, 8)}</span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase bg-gray-200 text-gray-700">
                              {b.status}
                            </span>
                          </div>
                          <div className="text-gray-600 space-y-0.5 text-[11px]">
                            <p className="flex items-center gap-1.5">
                              <Calendar size={12} className="text-gray-400" />
                              <span>{new Date(b.startTime).toLocaleDateString()}</span>
                            </p>
                            <p className="flex items-center gap-1.5 font-mono text-gray-500">
                              <Clock size={12} className="text-gray-400" />
                              <span>
                                {new Date(b.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(b.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </p>
                          </div>
                          <div className="pt-2 border-t border-gray-200/80 flex justify-between items-center font-semibold">
                            <span className="text-[10px] text-gray-400 uppercase">Payout</span>
                            <span className="text-emerald-700 font-bold">${b.amount.toFixed(2)}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* BAR 2: Future Bookings */}
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-[500px]">
                  <div className="p-4 bg-gray-50/80 border-b border-gray-200 flex justify-between items-center shrink-0">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div>
                      <h3 className="font-bold text-gray-900 text-sm">Upcoming Bookings</h3>
                    </div>
                    <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2 py-0.5 rounded-full">
                      {futureBookings.length}
                    </span>
                  </div>

                  <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {futureBookings.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center p-6 text-gray-400">
                        <Calendar size={36} className="mb-2 stroke-1" />
                        <p className="text-xs font-semibold">No upcoming reservations</p>
                        <p className="text-[11px] text-gray-400 mt-0.5">Confirmed future bookings will show here.</p>
                      </div>
                    ) : (
                      futureBookings.map(b => (
                        <div key={b.id} className="p-3.5 bg-emerald-50/60 rounded-xl border border-emerald-200 text-xs space-y-2 hover:bg-emerald-50 transition-colors">
                          <div className="flex justify-between items-start">
                            <span className="font-mono font-bold text-emerald-900">#{b.id.substring(0, 8)}</span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase bg-emerald-100 text-emerald-800 border border-emerald-200">
                              {b.status}
                            </span>
                          </div>
                          <div className="text-gray-700 space-y-0.5 text-[11px]">
                            <p className="flex items-center gap-1.5 font-semibold">
                              <Calendar size={12} className="text-emerald-600" />
                              <span>{new Date(b.startTime).toLocaleDateString()}</span>
                            </p>
                            <p className="flex items-center gap-1.5 font-mono text-gray-600">
                              <Clock size={12} className="text-emerald-600" />
                              <span>
                                {new Date(b.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(b.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </p>
                          </div>
                          <div className="pt-2 border-t border-emerald-200/70 flex justify-between items-center font-semibold">
                            <span className="text-[10px] text-gray-500 uppercase">Expected</span>
                            <span className="text-emerald-700 font-extrabold">${b.amount.toFixed(2)}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* BAR 3: Reviews */}
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-[500px]">
                  <div className="p-4 bg-gray-50/80 border-b border-gray-200 flex justify-between items-center shrink-0">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-amber-500"></div>
                      <h3 className="font-bold text-gray-900 text-sm">Guest Reviews</h3>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="bg-amber-100 text-amber-800 text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Star size={11} className="fill-amber-500 text-amber-500" />
                        {avgRating || '0'} ({reviews.length})
                      </span>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {reviews.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center p-6 text-gray-400">
                        <Star size={36} className="mb-2 stroke-1" />
                        <p className="text-xs font-semibold">No reviews yet</p>
                        <p className="text-[11px] text-gray-400 mt-0.5">Reviews submitted by renters will appear here.</p>
                      </div>
                    ) : (
                      reviews.map(r => (
                        <div key={r.id} className="p-3.5 bg-gray-50 rounded-xl border border-gray-200 text-xs space-y-2.5 hover:bg-gray-100/70 transition-colors">
                          <div className="flex justify-between items-center">
                            {/* Star Indicators */}
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3, 4, 5].map(star => (
                                <Star 
                                  key={star} 
                                  size={13} 
                                  className={star <= r.rating ? "text-amber-400 fill-amber-400" : "text-gray-300"} 
                                />
                              ))}
                              <span className="ml-1.5 font-bold text-gray-800 text-xs">{r.rating}.0</span>
                            </div>
                            <span className="text-[10px] text-gray-400">
                              {new Date(r.createdAt).toLocaleDateString()}
                            </span>
                          </div>

                          {/* Tags */}
                          {r.tags && (
                            <div className="flex flex-wrap gap-1 pt-1">
                              {r.tags.split(',').map((tag, i) => (
                                <span key={i} className="text-[10px] font-semibold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md border border-blue-100 flex items-center gap-1">
                                  <Tag size={9} />
                                  {tag.trim()}
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Comment */}
                          {r.comment ? (
                            <p className="text-gray-700 text-xs italic bg-gray-50 p-2.5 rounded-lg border border-gray-100">
                              "{r.comment}"
                            </p>
                          ) : (
                            <p className="text-[11px] text-gray-400 italic">No written comment provided.</p>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>

              </div>
            )
          )}
        </div>

        {/* Modal Footer with Locate Space Button */}
        <div className="p-4 bg-white border-t border-gray-200 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 font-mono">
              Space ID: {currentSpace.id.substring(0, 8)}
            </span>
            <span className="text-gray-300">&bull;</span>
            <span className="text-xs text-gray-400 font-mono">
              {lat.toFixed(4)}, {lng.toFixed(4)}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={onClose}
              className="text-xs"
            >
              Close
            </Button>

            <Button
              variant={showMapView ? "default" : "emerald"}
              size="sm"
              onClick={() => setShowMapView(prev => !prev)}
              className="text-xs shadow-md shadow-emerald-500/20 font-bold px-4"
              title={showMapView ? "Return to space history and bookings" : "Locate space on interactive map"}
            >
              {showMapView ? (
                <>
                  <Clock size={15} />
                  <span>View Space History</span>
                </>
              ) : (
                <>
                  <Navigation size={15} />
                  <span>Locate Space</span>
                </>
              )}
            </Button>
          </div>
        </div>

      </div>
    </div>
  );
};
