import React, { useState, useEffect } from 'react';
import { apiClient } from '../../services/apiClient';
import { 
  MapPin, 
  Search as SearchIcon, 
  Navigation, 
  X, 
  Clock, 
  DollarSign, 
  Car, 
  Sparkles,
  Filter,
  Star,
  AlertCircle,
  PlusCircle,
  CheckCircle2,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../providers/AuthProvider';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { parseAmenities } from '../../constants/amenitiesCatalog';
import { AmenityBadge } from '../../components/common/AmenityBadge';
import { WheelTimePicker } from '../../components/common/WheelTimePicker';
import { 
  VEHICLE_TYPE_CATALOG, 
  formatPlateNumber, 
  isValidPlateNumber,
  type VehicleTypeOption 
} from '../../constants/vehicleCatalog';
import type { Vehicle } from './VehiclesPage';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Input } from '../../components/ui/input';
import { Alert } from '../../components/ui/alert';
import { motion, AnimatePresence } from 'motion/react';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default marker icons in React-Leaflet
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';
let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

interface ParkingSpace {
  id: string;
  title: string;
  description: string;
  address: string;
  latitude: number;
  longitude: number;
  pricePerHour: number;
  status: string;
  features?: string | string[];
}

// Component to dynamically update map to new coordinates
const MapUpdater: React.FC<{ center: [number, number], bounds: [[number, number], [number, number]] | null }> = ({ center, bounds }) => {
  const map = useMap();
  const isFirstMount = React.useRef(true);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    try {
      if (bounds && Array.isArray(bounds) && bounds[0] && bounds[1] && !isNaN(bounds[0][0]) && !isNaN(bounds[0][1]) && !isNaN(bounds[1][0]) && !isNaN(bounds[1][1])) {
        map.fitBounds(bounds, { maxZoom: 15 });
      } else if (center && !isNaN(center[0]) && !isNaN(center[1])) {
        map.setView(center, 14);
      }
    } catch (e) {
      console.warn("MapUpdater navigation error:", e);
    }
  }, [center, bounds, map]);
  return null;
};

export const SearchPage: React.FC = () => {
  const auth = useAuth();
  
  // Search State
  const [locationQuery, setLocationQuery] = useState('');
  const [lat, setLat] = useState(13.0827); // Default Chennai
  const [lng, setLng] = useState(80.2707);
  const [bounds, setBounds] = useState<[[number, number], [number, number]] | null>(null);
  const [radius, setRadius] = useState('5.0');
  
  const [results, setResults] = useState<ParkingSpace[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [backendUserId, setBackendUserId] = useState<string | null>(null);

  // User Registered Vehicles State
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [showNoVehicleModal, setShowNoVehicleModal] = useState(false);
  const [pendingSpaceToReserve, setPendingSpaceToReserve] = useState<ParkingSpace | null>(null);
  const [showQuickAddVehicleModal, setShowQuickAddVehicleModal] = useState(false);

  // Quick Add Vehicle Form State
  const [quickType, setQuickType] = useState('FOUR_WHEELER');
  const [quickBrand, setQuickBrand] = useState('Honda');
  const [quickModel, setQuickModel] = useState('City');
  const [quickPlate, setQuickPlate] = useState('');
  const [quickAddError, setQuickAddError] = useState('');
  const [isSubmittingQuickVehicle, setIsSubmittingQuickVehicle] = useState(false);

  // Amenity Filter State
  const [activeAmenityFilter, setActiveAmenityFilter] = useState('ALL');

  // Mobile View Tab (List vs Map)
  const [mobileTab, setMobileTab] = useState<'list' | 'map'>('list');

  // Booking Modal State
  const [selectedSpace, setSelectedSpace] = useState<ParkingSpace | null>(null);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [existingReservations, setExistingReservations] = useState<any[]>([]);
  const [reserveError, setReserveError] = useState('');
  
  const loadUserVehicles = () => {
    return apiClient.get<Vehicle[]>('/vehicles')
      .then(res => {
        const list = res.data || [];
        setVehicles(list);
        return list;
      })
      .catch(err => {
        console.error("Failed to load user vehicles:", err);
        return [] as Vehicle[];
      });
  };

  useEffect(() => {
    if (auth.user?.access_token) {
      apiClient.get('/users/me').then(res => setBackendUserId(res.data.id));
      loadUserVehicles();
    }
    // Load initial nearby spaces on mount
    apiClient.get(`/search/nearby?lat=${lat}&lng=${lng}&radiusKm=50`)
      .then(res => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          setResults(res.data);
        }
      })
      .catch(() => {});
  }, [auth.user]);

  const openBookingModalForSpace = (space: ParkingSpace, targetVehicleId?: string, currentVehiclesList = vehicles) => {
    setSelectedSpace(space);

    // Auto-select if exactly 1 vehicle exists, or if targetVehicleId was provided
    if (targetVehicleId) {
      setSelectedVehicleId(targetVehicleId);
    } else if (currentVehiclesList.length === 1) {
      setSelectedVehicleId(currentVehiclesList[0].id);
    } else {
      setSelectedVehicleId('');
    }

    // Default to next upcoming whole hour (00 minutes) and 2 hours duration
    const now = new Date();
    now.setMinutes(0, 0, 0);
    now.setHours(now.getHours() + 1);

    const end = new Date(now);
    end.setHours(now.getHours() + 2);

    const pad = (n: number) => String(n).padStart(2, '0');
    const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;

    setStartTime(toISO(now));
    setEndTime(toISO(end));
    setReserveError('');

    apiClient.get(`/reservations/space/${space.id}`)
      .then(res => {
        const activeRes = res.data.filter((r: any) => r.status !== 'CANCELLED');
        setExistingReservations(activeRes);
      })
      .catch(err => console.error("Failed to fetch space reservations", err));
  };

  const handleSelectSpace = async (space: ParkingSpace) => {
    // If vehicles not yet loaded, load them now
    let currentList = vehicles;
    if (auth.user?.access_token && currentList.length === 0) {
      currentList = await loadUserVehicles();
    }

    // Check if user has NO vehicles registered
    if (currentList.length === 0) {
      setPendingSpaceToReserve(space);
      setShowNoVehicleModal(true);
      return;
    }

    openBookingModalForSpace(space, undefined, currentList);
  };

  const handleQuickAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPlate = formatPlateNumber(quickPlate);
    if (!cleanPlate || cleanPlate.length < 3) {
      setQuickAddError("Please enter a valid license plate number (e.g. TN 01 AB 1234).");
      return;
    }

    setIsSubmittingQuickVehicle(true);
    setQuickAddError('');

    try {
      const typeOption = VEHICLE_TYPE_CATALOG.find(t => t.value === quickType) || VEHICLE_TYPE_CATALOG[2];
      const payload = {
        plateReference: cleanPlate,
        type: quickType,
        brandName: quickBrand || 'Standard',
        modelName: quickModel || 'Vehicle',
        ownershipType: 'Self-Owned',
        lengthCm: typeOption.lengthCm,
        widthCm: typeOption.widthCm
      };

      const res = await apiClient.post<Vehicle>('/vehicles', payload);
      const newVehicle = res.data;
      
      const updatedList = [...vehicles, newVehicle];
      setVehicles(updatedList);
      setShowQuickAddVehicleModal(false);
      setQuickPlate('');

      // If user was in the middle of booking a space, proceed directly to booking with new vehicle!
      if (pendingSpaceToReserve) {
        openBookingModalForSpace(pendingSpaceToReserve, newVehicle.id, updatedList);
        setPendingSpaceToReserve(null);
      }
    } catch (err: any) {
      console.error("Quick add vehicle failed:", err);
      setQuickAddError(err.response?.data?.message || "Failed to add vehicle. Please check plate format.");
    } finally {
      setIsSubmittingQuickVehicle(false);
    }
  };

  const validateDates = () => {
    if (!startTime || !endTime) return "Please select both start and end times.";
    const start = new Date(startTime).getTime();
    const end = new Date(endTime).getTime();
    const now = new Date().getTime();

    if (start < now) return "Start time cannot be in the past.";
    if (end <= start) return "End time must be after start time.";

    // Check overlaps
    for (const res of existingReservations) {
      const resStart = new Date(res.startTime).getTime();
      const resEnd = new Date(res.endTime).getTime();
      if (start < resEnd && end > resStart) {
        return "These times overlap with an existing booking. Please select a different hourly time.";
      }
    }
    return null;
  };

  const handleGeocodeAndSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!locationQuery.trim()) return;
    
    setIsSearching(true);
    
    try {
      const geoRes = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(locationQuery)}`);
      const geoData = await geoRes.json();
      
      let searchLat = lat;
      let searchLng = lng;
      
      if (geoData && geoData.length > 0) {
        searchLat = parseFloat(geoData[0].lat);
        searchLng = parseFloat(geoData[0].lon);
        setLat(searchLat);
        setLng(searchLng);
        
        if (geoData[0].boundingbox) {
          const bbox = geoData[0].boundingbox;
          setBounds([
            [parseFloat(bbox[0]), parseFloat(bbox[2])],
            [parseFloat(bbox[1]), parseFloat(bbox[3])]
          ]);
        } else {
          setBounds(null);
        }
      } else {
        alert("Location not found. Please try a different query.");
        setIsSearching(false);
        return;
      }
      
      const res = await apiClient.get(`/search/nearby?lat=${searchLat}&lng=${searchLng}&radiusKm=${radius}`);
      setResults(res.data);
      
    } catch (err) {
      console.error("Search failed:", err);
      alert("Failed to search location.");
    } finally {
      setIsSearching(false);
    }
  };

  const getUserLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLat(position.coords.latitude);
          setLng(position.coords.longitude);
          setLocationQuery("My Current Location");
          
          apiClient.get(`/search/nearby?lat=${position.coords.latitude}&lng=${position.coords.longitude}&radiusKm=${radius}`)
            .then(res => setResults(res.data))
            .catch(err => console.error(err));
        },
        (err) => {
          console.error(err);
          alert("Could not get your location. Please allow location access.");
        }
      );
    }
  };

  const handleReserve = (e: React.FormEvent) => {
    e.preventDefault();
    if (!backendUserId || !selectedSpace) return;

    // Strict vehicle check
    if (!selectedVehicleId) {
      if (vehicles.length === 0) {
        setReserveError("You must add a vehicle before acquiring a parking space.");
      } else {
        setReserveError("Please choose which vehicle you are reserving the parking space for.");
      }
      return;
    }

    const error = validateDates();
    if (error) {
      setReserveError(error);
      return;
    }

    setReserveError('');

    // Calculate total price based on duration
    const startMs = new Date(startTime).getTime();
    const endMs = new Date(endTime).getTime();
    let hours = Math.round((endMs - startMs) / 3600000);
    if (hours < 1) hours = 1;
    const totalAmount = hours * selectedSpace.pricePerHour;

    const formattedStart = startTime.length === 16 ? `${startTime}:00` : startTime;
    const formattedEnd = endTime.length === 16 ? `${endTime}:00` : endTime;

    const params = new URLSearchParams();
    params.append('parkingSpaceId', selectedSpace.id);
    params.append('renterId', backendUserId);
    params.append('vehicleId', selectedVehicleId);
    params.append('startTime', formattedStart); 
    params.append('endTime', formattedEnd);
    params.append('amount', totalAmount.toString());
    params.append('idempotencyKey', `book-${Date.now()}`);

    apiClient.post(`/reservations/hold`, params, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    })
    .then(res => {
      alert(`Success! Parking space reserved successfully.\nReservation ID: ${res.data.id}`);
      setSelectedSpace(null);
      setSelectedVehicleId('');
    })
    .catch(err => {
      console.error(err);
      setReserveError("Failed to create reservation: " + (err.response?.data?.message || err.message));
    });
  };

  // Filter results by amenity
  const filteredResults = results.filter(space => {
    if (activeAmenityFilter === 'ALL') return true;
    const amenities = parseAmenities(space.features);
    return amenities.some(a => a.toLowerCase().includes(activeAmenityFilter.toLowerCase()));
  });

  const AMENITY_FILTER_OPTIONS = [
    { label: 'All Spaces', value: 'ALL' },
    { label: '⚡ EV Charging', value: 'EV Charging' },
    { label: '☂️ Covered Space', value: 'Covered' },
    { label: '🛡️ CCTV Monitored', value: 'CCTV' },
    { label: '🛣️ Paved Surface', value: 'Paved' },
    { label: '🔒 Gated Access', value: 'Gated' },
    { label: '🕒 24/7 Access', value: '24/7' },
  ];

  const selectedTypeConfig = VEHICLE_TYPE_CATALOG.find(t => t.value === quickType) || VEHICLE_TYPE_CATALOG[2];
  const quickBrands = selectedTypeConfig.brands;
  const currentBrandConfig = quickBrands.find(b => b.name === quickBrand);
  const quickModels = currentBrandConfig ? currentBrandConfig.models : ['Standard'];

  return (
    <div className="max-w-7xl mx-auto h-[calc(100vh-11.5rem)] lg:h-[calc(100vh-8.5rem)] min-h-[500px] flex flex-col relative rounded-2xl overflow-hidden shadow-lg border border-gray-200 bg-white">
      
      {/* 0 Vehicles Warning Dialog Modal */}
      <AnimatePresence>
        {showNoVehicleModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs overflow-y-auto"
            onClick={() => setShowNoVehicleModal(false)}
          >
            <motion.div 
              initial={{ scale: 0.94, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 15 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-md relative p-6 border border-gray-100 overflow-hidden my-auto text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-16 h-16 mx-auto rounded-3xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200 mb-4 shadow-2xs">
                <Car size={32} />
              </div>
              
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-200 mb-2">
                <AlertCircle size={13} />
                <span>Vehicle Required</span>
              </div>

              <h3 className="text-xl font-bold text-gray-900 tracking-tight">Add Your Vehicle First</h3>
              
              <p className="text-xs sm:text-sm text-gray-600 mt-2 leading-relaxed">
                In ParkLane, you cannot acquire or reserve a parking space without adding your vehicle to your profile.
                {pendingSpaceToReserve && (
                  <span className="block mt-1 font-semibold text-gray-800">
                    Reserving: {pendingSpaceToReserve.title}
                  </span>
                )}
              </p>

              <div className="mt-6 flex flex-col gap-2.5">
                <Button 
                  variant="primary"
                  size="lg"
                  onClick={() => {
                    setShowNoVehicleModal(false);
                    setShowQuickAddVehicleModal(true);
                  }}
                  className="w-full font-bold shadow-lg shadow-blue-500/25"
                >
                  <PlusCircle size={18} className="mr-1.5" />
                  Add Vehicle to Continue
                </Button>
                
                <Link to="/renter/vehicles" onClick={() => setShowNoVehicleModal(false)}>
                  <Button variant="outline" className="w-full text-xs font-bold text-gray-600">
                    Go to Full Vehicle Garage
                  </Button>
                </Link>

                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => {
                    setShowNoVehicleModal(false);
                    setPendingSpaceToReserve(null);
                  }}
                  className="text-xs text-gray-400 hover:text-gray-600 mt-1"
                >
                  Cancel
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick Add Vehicle Modal */}
      <AnimatePresence>
        {showQuickAddVehicleModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs overflow-y-auto"
            onClick={() => setShowQuickAddVehicleModal(false)}
          >
            <motion.div 
              initial={{ scale: 0.94, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 15 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-lg relative border border-gray-100 overflow-hidden my-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-slate-900 text-white">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                    <Car size={18} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">Add Vehicle to Profile</h3>
                    <p className="text-[11px] text-gray-400">Required before acquiring parking spaces</p>
                  </div>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setShowQuickAddVehicleModal(false)} 
                  className="h-8 w-8 p-0 text-gray-400 hover:text-white hover:bg-white/10 rounded-full"
                >
                  <X size={18} />
                </Button>
              </div>

              <form onSubmit={handleQuickAddVehicle} className="p-5 sm:p-6 space-y-4">
                {quickAddError && (
                  <Alert variant="destructive" title="Vehicle Error">
                    {quickAddError}
                  </Alert>
                )}

                {/* Vehicle Type */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    Vehicle Type
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {VEHICLE_TYPE_CATALOG.slice(0, 3).map(t => (
                      <button
                        type="button"
                        key={t.value}
                        onClick={() => {
                          setQuickType(t.value);
                          setQuickBrand(t.brands[0]?.name || 'Standard');
                          setQuickModel(t.brands[0]?.models[0] || 'Model');
                        }}
                        className={`p-2.5 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                          quickType === t.value 
                            ? 'border-blue-600 bg-blue-50 text-blue-700 font-bold ring-1 ring-blue-600' 
                            : 'border-gray-200 hover:border-gray-300 text-gray-600'
                        }`}
                      >
                        <span className="text-lg">{t.icon}</span>
                        <span className="text-[11px] truncate w-full">{t.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Brand & Model */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                      Brand
                    </label>
                    <select
                      value={quickBrand}
                      onChange={(e) => {
                        setQuickBrand(e.target.value);
                        const bConf = quickBrands.find(b => b.name === e.target.value);
                        if (bConf && bConf.models[0]) {
                          setQuickModel(bConf.models[0]);
                        }
                      }}
                      className="w-full px-3 py-2 text-xs font-medium border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {quickBrands.map(b => (
                        <option key={b.name} value={b.name}>{b.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                      Model
                    </label>
                    <select
                      value={quickModel}
                      onChange={(e) => setQuickModel(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-medium border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {quickModels.map(m => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* License Plate Number */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                    <span>License Plate Number <span className="text-rose-500">*</span></span>
                    <span className="text-[10px] text-gray-400 font-normal">e.g. TN 01 AB 1234</span>
                  </label>
                  <Input 
                    type="text" 
                    placeholder="Enter license plate..." 
                    value={quickPlate}
                    onChange={(e) => {
                      setQuickPlate(formatPlateNumber(e.target.value));
                      setQuickAddError('');
                    }}
                    className="font-mono uppercase font-bold tracking-wider"
                    required
                  />
                </div>

                <div className="p-3 bg-slate-50 rounded-2xl border border-gray-200/80 text-[11px] text-gray-500 flex items-center gap-2">
                  <ShieldCheck size={16} className="text-emerald-600 shrink-0" />
                  <span>This vehicle will be saved to your garage and attached to your reservation pass.</span>
                </div>

                <div className="pt-2 flex items-center gap-3">
                  <Button 
                    type="button" 
                    variant="outline"
                    onClick={() => setShowQuickAddVehicleModal(false)}
                    className="flex-1 text-xs font-bold text-gray-600"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    variant="primary"
                    disabled={isSubmittingQuickVehicle}
                    className="flex-[2] text-xs font-bold shadow-md shadow-blue-500/20"
                  >
                    {isSubmittingQuickVehicle ? 'Saving Vehicle...' : 'Save & Continue Booking'}
                  </Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Booking Modal */}
      <AnimatePresence>
        {selectedSpace && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-xs overflow-y-auto"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedSpace(null);
            }}
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 12 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-lg relative max-h-[92vh] flex flex-col border border-gray-100 overflow-hidden my-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="p-5 sm:p-6 border-b border-gray-100 flex items-start justify-between bg-slate-900 text-white shrink-0">
                <div className="pr-6">
                  <div className="flex items-center gap-2 mb-1">
                    <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">{selectedSpace.title}</h2>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-emerald-500/20 text-emerald-300 rounded-full border border-emerald-500/30">
                      Hourly Booking
                    </span>
                  </div>
                  <p className="text-xs text-gray-300 flex items-center">
                    <MapPin size={13} className="mr-1 text-emerald-400 shrink-0" /> 
                    <span className="line-clamp-1">{selectedSpace.address}</span>
                  </p>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setSelectedSpace(null)} 
                  className="h-8 w-8 p-0 text-gray-400 hover:text-white hover:bg-white/10 rounded-full shrink-0"
                >
                  <X size={18} />
                </Button>
              </div>
              
              {/* Modal Body with Vehicle Selection and Wheel Picker */}
              <div className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1">
                
                {/* VEHICLE REQUIREMENT SECTION */}
                {vehicles.length === 0 ? (
                  <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 flex flex-col items-center text-center gap-2">
                    <AlertCircle size={24} className="text-amber-600" />
                    <div>
                      <p className="text-xs font-bold text-amber-900">No Vehicle Found in Profile</p>
                      <p className="text-[11px] text-amber-700 mt-0.5">You must add a vehicle before acquiring this parking space.</p>
                    </div>
                    <Button 
                      type="button" 
                      size="sm" 
                      variant="primary"
                      onClick={() => setShowQuickAddVehicleModal(true)}
                      className="mt-1 font-bold text-xs"
                    >
                      <PlusCircle size={14} className="mr-1" />
                      Add Vehicle Now
                    </Button>
                  </div>
                ) : vehicles.length === 1 ? (
                  /* Single Vehicle Attached Card */
                  <div className="p-3.5 bg-blue-50/70 rounded-2xl border border-blue-200/80 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-blue-900 uppercase tracking-wider flex items-center gap-1.5">
                        <Car size={13} className="text-blue-600" />
                        Assigned Vehicle for Booking
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded-full border border-emerald-300">
                        <CheckCircle2 size={11} className="text-emerald-600" />
                        Verified Vehicle Attached
                      </span>
                    </div>
                    
                    <div className="flex items-center justify-between pt-1">
                      <div>
                        <p className="text-xs sm:text-sm font-bold text-gray-900">
                          {vehicles[0].brandName ? `${vehicles[0].brandName} ${vehicles[0].modelName || ''}`.trim() : vehicles[0].type}
                        </p>
                        <p className="text-[10px] text-gray-500 font-medium">
                          {vehicles[0].type} &bull; {vehicles[0].ownershipType || 'Self-Owned'}
                        </p>
                      </div>
                      
                      <span className="text-xs font-mono font-bold bg-amber-100 text-amber-950 border border-amber-300 px-2.5 py-1 rounded-md shadow-2xs uppercase tracking-wider">
                        {vehicles[0].plateReference}
                      </span>
                    </div>
                  </div>
                ) : (
                  /* Multiple Vehicles Selection Prompt */
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-1">
                        <Car size={14} className="text-blue-600" />
                        Choose Vehicle for This Space <span className="text-rose-500 font-black">*</span>
                      </label>
                      <span className="text-[10px] font-bold text-gray-500">
                        {vehicles.length} vehicles available
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500">
                      Select which of your registered vehicles you are parking in this spot:
                    </p>

                    <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto pr-1">
                      {vehicles.map(v => {
                        const isSelected = selectedVehicleId === v.id;
                        return (
                          <div
                            key={v.id}
                            onClick={() => {
                              setSelectedVehicleId(v.id);
                              setReserveError('');
                            }}
                            className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                              isSelected
                                ? 'border-blue-600 bg-blue-50/80 shadow-xs ring-1 ring-blue-600'
                                : 'border-gray-200 hover:border-gray-300 bg-gray-50/50'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                                isSelected ? 'bg-blue-600 text-white' : 'bg-white text-gray-500 border border-gray-200'
                              }`}>
                                <Car size={16} />
                              </div>
                              <div>
                                <p className="text-xs sm:text-sm font-bold text-gray-900">
                                  {v.brandName ? `${v.brandName} ${v.modelName || ''}`.trim() : v.type}
                                </p>
                                <p className="text-[10px] text-gray-500 font-medium">{v.type}</p>
                              </div>
                            </div>
                            
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-mono font-bold bg-amber-100 text-amber-950 border border-amber-300 px-2 py-0.5 rounded shadow-2xs uppercase tracking-wider">
                                {v.plateReference}
                              </span>
                              <div className={`w-5 h-5 rounded-full flex items-center justify-center border transition-colors ${
                                isSelected ? 'bg-blue-600 border-blue-600 text-white' : 'border-gray-300 bg-white'
                              }`}>
                                {isSelected && <CheckCircle2 size={13} className="text-white" />}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Display Space Amenities in Booking Modal */}
                {(() => {
                  const amenities = parseAmenities(selectedSpace.features);
                  if (amenities.length === 0) return null;
                  return (
                    <div className="p-3 bg-slate-50 rounded-2xl border border-gray-200/80">
                      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                        <Sparkles size={12} className="text-blue-600" />
                        Included Amenities & Features
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {amenities.map(a => (
                          <AmenityBadge key={a} name={a} size="sm" variant="blue" />
                        ))}
                      </div>
                    </div>
                  );
                })()}

                <form id="booking-reserve-form" onSubmit={handleReserve} className="space-y-4">
                  {reserveError && (
                    <Alert variant="destructive" title="Booking Error">
                      {reserveError}
                    </Alert>
                  )}
                  
                  {/* Wheel-based Hourly Time Selection */}
                  <WheelTimePicker 
                    startTime={startTime}
                    endTime={endTime}
                    pricePerHour={selectedSpace.pricePerHour}
                    onChange={(newStart, newEnd) => {
                      setStartTime(newStart);
                      setEndTime(newEnd);
                      setReserveError('');
                    }}
                  />
                </form>
              </div>
              
              {/* Modal Footer with Confirm Action */}
              <div className="p-4 sm:p-5 border-t border-gray-100 bg-gray-50/80 shrink-0 flex items-center gap-3">
                <Button 
                  type="button" 
                  variant="outline"
                  onClick={() => setSelectedSpace(null)}
                  className="flex-1 text-xs font-bold text-gray-600 hover:bg-gray-100"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  form="booking-reserve-form"
                  variant="primary"
                  size="lg"
                  disabled={!selectedVehicleId && vehicles.length > 0}
                  className="flex-[2] text-xs sm:text-sm font-bold shadow-lg shadow-blue-500/25 disabled:opacity-60"
                >
                  <DollarSign size={16} className="mr-1" />
                  {!selectedVehicleId && vehicles.length > 1
                    ? 'Select Vehicle to Confirm'
                    : `Confirm Booking ($${(selectedSpace.pricePerHour).toFixed(2)}/hr)`}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search Header */}
      <div className="bg-white p-4 sm:p-5 z-[500] border-b border-gray-200 shadow-2xs relative space-y-3">
        <form onSubmit={handleGeocodeAndSearch} className="flex flex-col md:flex-row gap-3 md:gap-4 md:items-end">
          <div className="flex-1">
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Where do you want to park?</label>
            <Input 
              type="text" 
              placeholder="Enter city, neighborhood, or address..." 
              value={locationQuery} 
              onChange={e => setLocationQuery(e.target.value)}
              startIcon={<MapPin size={18} />}
            />
          </div>
          
          <div className="flex items-end gap-2">
            <div className="w-28 sm:w-32">
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 truncate">Radius (km)</label>
              <Input 
                type="number" 
                step="0.1" 
                value={radius} 
                onChange={e => setRadius(e.target.value)}
              />
            </div>
            <div>
              <Button 
                type="button" 
                variant="outline"
                size="icon"
                onClick={getUserLocation} 
                title="Use My Location" 
                className="text-blue-600 hover:text-blue-700 hover:bg-blue-50/80 border-slate-200"
              >
                <Navigation size={18} />
              </Button>
            </div>
            <div className="flex-1 sm:flex-none">
              <Button 
                type="submit" 
                variant="primary"
                disabled={isSearching} 
                className="w-full sm:w-auto min-w-[130px] font-bold shadow-md shadow-blue-500/20"
              >
                {isSearching ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                ) : (
                  <SearchIcon size={16} className="mr-1.5" />
                )}
                Search
              </Button>
            </div>
          </div>
        </form>

        {/* Quick Amenity Filter Pills */}
        {results.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pt-1 pb-0.5 scrollbar-none">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider shrink-0 flex items-center gap-1">
              <Filter size={12} /> Filter:
            </span>
            {AMENITY_FILTER_OPTIONS.map(opt => {
              const isSelected = activeAmenityFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setActiveAmenityFilter(opt.value)}
                  className={`text-xs px-3 py-1 rounded-full font-semibold shrink-0 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Mobile Tab View Selector (visible on < lg) */}
      <div className="lg:hidden flex border-b border-gray-200 bg-white sticky top-0 z-[450] shadow-2xs">
        <button
          type="button"
          onClick={() => setMobileTab('list')}
          className={`flex-1 py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 border-b-2 transition-all relative ${
            mobileTab === 'list' 
              ? 'border-blue-600 text-blue-600 bg-blue-50/40' 
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <Car size={16} /> List View ({filteredResults.length})
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('map')}
          className={`flex-1 py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 border-b-2 transition-all relative ${
            mobileTab === 'map' 
              ? 'border-blue-600 text-blue-600 bg-blue-50/40' 
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <MapPin size={16} /> Map View
        </button>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
        {/* Results Sidebar */}
        <div className={`w-full lg:w-96 xl:w-2/5 bg-gray-50/80 border-r border-gray-200 overflow-y-auto z-[400] relative shadow-[4px_0_15px_-3px_rgba(0,0,0,0.06)] ${
          mobileTab === 'list' ? 'flex-1' : 'hidden lg:block'
        }`}>
          <div className="p-5">
            <h2 className="font-bold text-base text-gray-800 flex items-center">
              {filteredResults.length > 0 ? (
                <><Car size={18} className="mr-2 text-blue-600"/> {filteredResults.length} spaces found nearby</>
              ) : (
                'No spaces found'
              )}
            </h2>
            
            <div className="mt-4 space-y-4">
              {filteredResults.map((space) => {
                const mockRating = (4.0 + (space.id.charCodeAt(0) % 10) / 10).toFixed(1);
                const mockReviews = (space.id.charCodeAt(1) % 50) + 5;
                
                const R = 6371;
                const dLat = (space.latitude - lat) * Math.PI / 180;
                const dLon = (space.longitude - lng) * Math.PI / 180;
                const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                          Math.cos(lat * Math.PI / 180) * Math.cos(space.latitude * Math.PI / 180) *
                          Math.sin(dLon/2) * Math.sin(dLon/2);
                const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
                const distanceKm = (R * c).toFixed(1);

                const amenities = parseAmenities(space.features);

                return (
                  <motion.div
                    key={space.id}
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.15 }}
                  >
                    <Card className="p-5 border-gray-200/90 hover:border-blue-300 hover:shadow-md transition-all cursor-pointer group">
                      <div className="flex justify-between items-start mb-2 gap-2">
                        <h3 className="font-bold text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-1 text-sm sm:text-base">
                          {space.title}
                        </h3>
                        <Badge variant="emerald" className="text-[10px] shrink-0 font-extrabold">
                          AVAILABLE
                        </Badge>
                      </div>
                      
                      <div className="flex items-center gap-2 mb-2.5">
                        <div className="flex items-center text-amber-500 gap-1">
                          <Star size={13} className="fill-amber-400 text-amber-400" />
                          <span className="text-xs font-bold text-gray-800">{mockRating}</span>
                          <span className="text-[10px] text-gray-400">({mockReviews})</span>
                        </div>
                        <span className="text-gray-300">•</span>
                        <span className="text-xs font-bold text-gray-500">{distanceKm} km away</span>
                      </div>

                      <p className="text-xs sm:text-sm text-gray-600 mb-3 line-clamp-2 leading-relaxed">{space.description || space.address}</p>
                      
                      {/* Space Amenities / Features Pills */}
                      {amenities.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-3.5">
                          {amenities.slice(0, 3).map(f => (
                            <AmenityBadge key={f} name={f} size="sm" variant="blue" />
                          ))}
                          {amenities.length > 3 && (
                            <span className="text-[10px] text-gray-400 self-center font-bold">
                              +{amenities.length - 3} more
                            </span>
                          )}
                        </div>
                      )}

                      <div className="pt-3.5 border-t border-gray-100 flex justify-between items-center mt-auto">
                        <div>
                          <p className="text-[10px] text-gray-400 uppercase tracking-wider font-bold mb-0.5">Rate</p>
                          <p className="text-base sm:text-lg font-black text-gray-900">
                            ${(space.pricePerHour).toFixed(2)} <span className="text-xs font-medium text-gray-500">/ hr</span>
                          </p>
                        </div>
                        <Button 
                          size="sm" 
                          variant="primary"
                          onClick={() => handleSelectSpace(space)}
                          className="px-5 font-bold shadow-md shadow-blue-500/20"
                        >
                          Reserve
                        </Button>
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
              
              {isSearching && (
                <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                  <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-4" />
                  <p className="font-medium text-sm">Searching area...</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Interactive Map */}
        <div className={`flex-1 relative bg-gray-100 z-0 min-h-[350px] lg:min-h-0 ${mobileTab === 'map' ? 'block min-h-[calc(100vh-320px)]' : 'hidden lg:block'}`}>
          <MapContainer 
            center={[isNaN(lat) ? 13.0827 : lat, isNaN(lng) ? 80.2707 : lng]} 
            zoom={14} 
            scrollWheelZoom={true} 
            className="w-full h-full"
            zoomControl={false}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            
            <MapUpdater center={[isNaN(lat) ? 13.0827 : lat, isNaN(lng) ? 80.2707 : lng]} bounds={bounds} />
            
            {filteredResults
              .filter(space => !isNaN(Number(space.latitude)) && !isNaN(Number(space.longitude)))
              .map(space => (
                <Marker key={space.id} position={[Number(space.latitude), Number(space.longitude)]}>
                <Popup className="rounded-2xl shadow-xl border-none p-0 overflow-hidden">
                  <div className="min-w-[220px]">
                    <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-3 text-white">
                      <h4 className="font-bold text-sm mb-0.5 truncate">{space.title}</h4>
                      <div className="flex justify-between items-center text-xs text-blue-100 font-medium">
                        <span>${(space.pricePerHour).toFixed(2)} / hr</span>
                        <span className="bg-white/20 px-1.5 py-0.5 rounded uppercase tracking-wider text-[10px]">{(4.0 + (space.id.charCodeAt(0) % 10) / 10).toFixed(1)} ★</span>
                      </div>
                    </div>
                    <div className="p-3 bg-white space-y-2">
                      <p className="text-xs text-gray-600 line-clamp-2">{space.address}</p>
                      {(() => {
                        const ams = parseAmenities(space.features);
                        if (ams.length === 0) return null;
                        return (
                          <div className="flex flex-wrap gap-1">
                            {ams.slice(0, 2).map(a => (
                              <span key={a} className="bg-blue-50 text-blue-700 text-[9px] px-1.5 py-0.5 rounded font-semibold">
                                {a}
                              </span>
                            ))}
                            {ams.length > 2 && (
                              <span className="text-[9px] text-gray-400 font-bold">+{ams.length - 2}</span>
                            )}
                          </div>
                        );
                      })()}
                      <Button 
                        size="sm"
                        variant="primary"
                        onClick={() => handleSelectSpace(space)}
                        className="w-full font-bold text-xs py-2 shadow-xs shadow-blue-500/20"
                      >
                        Select Space
                      </Button>
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </div>
    </div>
  );
};
