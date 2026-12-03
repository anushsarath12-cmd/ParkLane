import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiClient } from '../../services/apiClient';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import { 
  MapPin, 
  Navigation, 
  ArrowLeft, 
  Check, 
  Sparkles, 
  Plus, 
  X,
  Zap,
  ShieldCheck,
  Umbrella,
  Sun,
  Layers,
  Lock,
  Clock,
  Lightbulb,
  Accessibility,
  Car
} from 'lucide-react';
import { AVAILABLE_AMENITIES } from '../../constants/amenitiesCatalog';
import { AmenityBadge } from '../../components/common/AmenityBadge';
import { Button } from '../../components/ui/button';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';
let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

const LocationSelector: React.FC<{ setLocation: (lat: number, lng: number) => void }> = ({ setLocation }) => {
  useMapEvents({
    click(e) {
      setLocation(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
};

export const AddParkingSpacePage: React.FC = () => {
  const navigate = useNavigate();

  const [isPublishing, setIsPublishing] = useState(false);
  const [type, setType] = useState('DRIVEWAY');
  const [title, setTitle] = useState('');
  const [address, setAddress] = useState('');
  const [price, setPrice] = useState('50.00');
  const [lat, setLat] = useState(13.0827);
  const [lng, setLng] = useState(80.2707);

  // Amenities & Features State
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([
    'EV Charging',
    'CCTV Monitored',
    'Paved / Asphalt Surface'
  ]);
  const [customAmenityInput, setCustomAmenityInput] = useState('');

  const reverseGeocode = async (latitude: number, longitude: number) => {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
      const data = await res.json();
      if (data && data.display_name) {
        setAddress(data.display_name);
      }
    } catch (err) {
      console.error("Geocoding failed", err);
    }
  };

  const handleMapClick = (l: number, lg: number) => {
    setLat(l);
    setLng(lg);
    reverseGeocode(l, lg);
  };

  const getUserLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          handleMapClick(position.coords.latitude, position.coords.longitude);
        }
      );
    }
  };

  const toggleAmenity = (name: string) => {
    setSelectedAmenities(prev => {
      if (prev.includes(name)) {
        return prev.filter(item => item !== name);
      } else {
        // If selecting Covered Space, toggle off Uncovered Space, and vice-versa
        let updated = [...prev];
        if (name === 'Covered Space') {
          updated = updated.filter(item => item !== 'Uncovered Space');
        } else if (name === 'Uncovered Space') {
          updated = updated.filter(item => item !== 'Covered Space');
        }
        return [...updated, name];
      }
    });
  };

  const handleAddCustomAmenity = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customAmenityInput.trim();
    if (!trimmed) return;
    if (!selectedAmenities.some(a => a.toLowerCase() === trimmed.toLowerCase())) {
      setSelectedAmenities(prev => [...prev, trimmed]);
    }
    setCustomAmenityInput('');
  };

  const handleRemoveAmenity = (name: string) => {
    setSelectedAmenities(prev => prev.filter(item => item !== name));
  };

  const getAmenityIcon = (iconName: string) => {
    switch (iconName) {
      case 'Zap': return <Zap size={16} className="text-emerald-500 shrink-0" />;
      case 'Shield': return <ShieldCheck size={16} className="text-blue-500 shrink-0" />;
      case 'Umbrella': return <Umbrella size={16} className="text-indigo-500 shrink-0" />;
      case 'Sun': return <Sun size={16} className="text-amber-500 shrink-0" />;
      case 'Layers': return <Layers size={16} className="text-slate-500 shrink-0" />;
      case 'Lock': return <Lock size={16} className="text-purple-500 shrink-0" />;
      case 'Clock': return <Clock size={16} className="text-cyan-500 shrink-0" />;
      case 'Lightbulb': return <Lightbulb size={16} className="text-yellow-500 shrink-0" />;
      case 'Accessibility': return <Accessibility size={16} className="text-teal-500 shrink-0" />;
      case 'Car': return <Car size={16} className="text-orange-500 shrink-0" />;
      default: return <Sparkles size={16} className="text-emerald-500 shrink-0" />;
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !address.trim()) {
      alert("Please enter a title and select a location on the map.");
      return;
    }

    setIsPublishing(true);

    try {
      const userRes = await apiClient.get('/users/me');
      const ownerId = userRes.data.id;

      const params = new URLSearchParams();
      params.append('ownerId', ownerId);
      params.append('title', title.trim());
      params.append('address', address.trim());
      params.append('pricePerHour', price);
      params.append('lat', lat.toString());
      params.append('lng', lng.toString());
      params.append('type', type);
      if (selectedAmenities.length > 0) {
        params.append('features', selectedAmenities.join(', '));
      }

      const res = await apiClient.post(`/parking-spaces`, params, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
      });

      const spaceId = res.data.id;

      // Index in geo cache
      await apiClient.post(`/search/index?spaceId=${spaceId}&lat=${lat}&lng=${lng}`).catch(() => {});

      // Publish the space
      await apiClient.post(`/parking-spaces/${spaceId}/publish`).catch(() => {});

      // Create default 24/7 availability rules
      const days = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
      for (const day of days) {
        const ruleParams = new URLSearchParams();
        ruleParams.append('dayOfWeek', day);
        ruleParams.append('startTime', '00:00');
        ruleParams.append('endTime', '23:59');
        await apiClient.post(`/parking-spaces/${spaceId}/rules`, ruleParams, {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        }).catch(() => {});
      }

      alert("Success! Your new parking space with amenities has been published.");
      navigate('/owner/parking');
    } catch (err) {
      console.error("Error publishing space:", err);
      alert("Failed to publish parking space. Please try again.");
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      
      {/* Navigation & Header */}
      <div className="flex items-center justify-between border-b border-gray-200 pb-4">
        <div className="flex items-center gap-3">
          <Link
            to="/owner/parking"
            className="p-2 rounded-xl bg-white border border-gray-200 text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-colors shadow-sm"
            title="Back to My Spaces"
          >
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
              <Sparkles size={22} className="text-emerald-500" />
              Add New Parking Space
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Set location coordinates, pricing, category, and highlight premium amenities.
            </p>
          </div>
        </div>
      </div>

      {/* Main Publishing Card */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="flex flex-col lg:flex-row">
          
          {/* Left Column: Interactive Map */}
          <div className="w-full lg:w-1/2 h-96 lg:h-auto min-h-[460px] relative bg-gray-100">
            <div className="absolute top-4 left-4 z-[500] bg-white/95 backdrop-blur-sm p-3 rounded-2xl shadow-md max-w-[85%] border border-gray-200 pointer-events-none">
              <p className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                <MapPin size={14} className="text-emerald-600" />
                1. Click on the map to place the parking pin
              </p>
              <p className="text-[11px] text-gray-500 mt-0.5">
                The full address will automatically resolve via reverse geocoding.
              </p>
            </div>
            
            <button 
              type="button" 
              onClick={getUserLocation} 
              className="absolute bottom-4 right-4 z-[500] bg-white p-3 rounded-2xl shadow-lg hover:bg-gray-50 text-emerald-600 transition-all pointer-events-auto border border-gray-200"
              title="Use My Current Location"
            >
              <Navigation size={20} />
            </button>

            <MapContainer center={[lat, lng]} zoom={13} className="w-full h-full min-h-[460px]">
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <LocationSelector setLocation={handleMapClick} />
              <Marker position={[lat, lng]} />
            </MapContainer>
          </div>

          {/* Right Column: Space Details Form */}
          <div className="w-full lg:w-1/2 p-6 sm:p-10 flex flex-col justify-between">
            <form onSubmit={handlePublish} className="space-y-6">
              
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                  2. Listing Title <span className="text-rose-500">*</span>
                </label>
                <input 
                  type="text" 
                  required 
                  value={title} 
                  onChange={e => setTitle(e.target.value)} 
                  placeholder="e.g. Spacious Secure Driveway near Metro Station" 
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 p-3.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:outline-none transition-all shadow-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                  3. Full Address <span className="text-rose-500">*</span>
                </label>
                <input 
                  type="text" 
                  required 
                  value={address} 
                  onChange={e => setAddress(e.target.value)} 
                  placeholder="Click the map to fetch address..." 
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 p-3.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:outline-none transition-all shadow-sm"
                />
                <p className="text-[11px] text-gray-400 mt-1">
                  Latitude: {lat.toFixed(5)}, Longitude: {lng.toFixed(5)}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                    4. Hourly Rate ($) <span className="text-rose-500">*</span>
                  </label>
                  <input 
                    type="number" 
                    step="0.5" 
                    min="1"
                    required 
                    value={price} 
                    onChange={e => setPrice(e.target.value)} 
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 p-3.5 text-sm font-semibold focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:outline-none transition-all shadow-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                    5. Space Type <span className="text-rose-500">*</span>
                  </label>
                  <select 
                    value={type} 
                    onChange={e => setType(e.target.value)} 
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 p-3.5 text-sm font-semibold focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:outline-none transition-all shadow-sm"
                  >
                    <option value="DRIVEWAY">Driveway</option>
                    <option value="GARAGE">Garage</option>
                    <option value="COMMERCIAL_LOT">Commercial Lot</option>
                    <option value="STREET">Street Spot</option>
                  </select>
                </div>
              </div>

              {/* 6. Amenities and Features Section */}
              <div className="pt-2 border-t border-gray-100">
                <div className="flex justify-between items-center mb-2.5">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                      6. Amenities & Space Features
                    </label>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      Select all features available to attract renters (EV charging, CCTV, pavement, etc.)
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full shrink-0">
                    {selectedAmenities.length} selected
                  </span>
                </div>

                {/* Predefined Amenity Selection Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                  {AVAILABLE_AMENITIES.map(amenity => {
                    const isSelected = selectedAmenities.includes(amenity.name);
                    return (
                      <button
                        type="button"
                        key={amenity.id}
                        onClick={() => toggleAmenity(amenity.name)}
                        className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-left transition-all ${
                          isSelected
                            ? 'bg-emerald-50/90 border-emerald-300 text-emerald-950 shadow-xs'
                            : 'bg-white border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        <div className="mt-0.5">{getAmenityIcon(amenity.iconName)}</div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold leading-snug truncate">{amenity.name}</p>
                          <p className="text-[10px] text-gray-500 leading-tight line-clamp-1">{amenity.description}</p>
                        </div>
                        <div className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                          isSelected ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-gray-300 bg-white'
                        }`}>
                          {isSelected && <Check size={11} strokeWidth={3} />}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Custom Amenity Tag Entry */}
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={customAmenityInput}
                    onChange={e => setCustomAmenityInput(e.target.value)}
                    placeholder="Add other feature (e.g. Guard On-duty, Water Wash)..."
                    className="flex-1 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:bg-white focus:outline-none transition-all shadow-xs"
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomAmenity(e);
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomAmenity}
                    disabled={!customAmenityInput.trim()}
                    className="inline-flex items-center gap-1 bg-gray-100 hover:bg-emerald-50 hover:text-emerald-700 text-gray-700 text-xs font-bold px-3 py-2 rounded-xl border border-gray-200 transition-colors disabled:opacity-40"
                  >
                    <Plus size={14} />
                    <span>Add</span>
                  </button>
                </div>

                {/* Selected Amenities Badges Display */}
                {selectedAmenities.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5 p-2.5 bg-gray-50 rounded-xl border border-gray-200">
                    {selectedAmenities.map(name => (
                      <span 
                        key={name} 
                        className="inline-flex items-center gap-1.5 bg-white border border-emerald-200 text-emerald-900 text-[11px] font-medium px-2 py-0.5 rounded-lg shadow-xs"
                      >
                        <AmenityBadge name={name} size="sm" variant="emerald" />
                        <button
                          type="button"
                          onClick={() => handleRemoveAmenity(name)}
                          className="text-gray-400 hover:text-rose-600 transition-colors p-0.5"
                          title="Remove"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-6 border-t border-gray-100 flex items-center justify-end gap-3">
                <Link to="/owner/parking">
                  <Button variant="outline" size="default" type="button">
                    Cancel
                  </Button>
                </Link>

                <Button 
                  type="submit" 
                  variant="emerald"
                  size="default"
                  disabled={isPublishing || !address} 
                  isLoading={isPublishing}
                  className="font-bold shadow-md shadow-emerald-500/25 px-7"
                >
                  <Check size={18} />
                  <span>Publish Space</span>
                </Button>
              </div>

            </form>
          </div>

        </div>
      </div>

    </div>
  );
};
