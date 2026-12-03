import React, { useState, useEffect } from 'react';
import { useAuth } from '../../providers/AuthProvider';
import { Link } from 'react-router-dom';
import { apiClient } from '../../services/apiClient';
import { 
  MapPin, 
  PlusCircle, 
  Search as SearchIcon, 
  Filter, 
  Edit2, 
  X, 
  Check, 
  ChevronRight,
  Building
} from 'lucide-react';
import { AVAILABLE_AMENITIES, parseAmenities } from '../../constants/amenitiesCatalog';
import { AmenityBadge } from '../../components/common/AmenityBadge';
import { SpaceDetailsModal } from '../../components/common/SpaceDetailsModal';
import { Card } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Select } from '../../components/ui/select';

interface ParkingSpace {
  id: string;
  title: string;
  address: string;
  latitude?: number;
  longitude?: number;
  type: string;
  status: string;
  pricePerHour: number;
  features?: string | string[];
}

export const ManageParkingPage: React.FC = () => {
  const auth = useAuth();
  const [spaces, setSpaces] = useState<ParkingSpace[]>([]);
  const [isLoadingSpaces, setIsLoadingSpaces] = useState(true);

  // Filters and Search
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [filterAmenity, setFilterAmenity] = useState('ALL');
  const [filterMaxPrice, setFilterMaxPrice] = useState('');

  // Editing State
  const [editingSpace, setEditingSpace] = useState<ParkingSpace | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editStatus, setEditStatus] = useState('');
  const [editAmenities, setEditAmenities] = useState<string[]>([]);

  // Space Details Mini Page / Popup Modal State
  const [selectedSpaceModal, setSelectedSpaceModal] = useState<ParkingSpace | null>(null);

  useEffect(() => {
    if (auth.user?.access_token) {
      apiClient.get('/users/me').then(res => {
        fetchSpaces(res.data.id);
      });
    }
  }, [auth.user]);

  const fetchSpaces = (ownerId: string) => {
    setIsLoadingSpaces(true);
    apiClient.get(`/parking-spaces/owner/${ownerId}`)
      .then(spacesRes => {
        setSpaces(spacesRes.data);
      })
      .catch(err => console.error("Error fetching owner spaces:", err))
      .finally(() => setIsLoadingSpaces(false));
  };

  const handleOpenSpaceDetails = (space: ParkingSpace) => {
    setSelectedSpaceModal(space);
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSpace) return;
    
    try {
      const params = new URLSearchParams();
      params.append('title', editTitle);
      params.append('pricePerHour', editPrice);
      params.append('status', editStatus);
      params.append('features', editAmenities.join(', '));
      
      const res = await apiClient.put(`/parking-spaces/${editingSpace.id}`, params, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
      });
      
      setSpaces(prev => prev.map(s => s.id === editingSpace.id ? res.data : s));
      if (selectedSpaceModal?.id === editingSpace.id) {
        setSelectedSpaceModal(res.data);
      }
      setEditingSpace(null);
    } catch (err) {
      console.error("Failed to update space", err);
      alert("Failed to update.");
    }
  };

  const toggleEditAmenity = (name: string) => {
    setEditAmenities(prev => {
      if (prev.includes(name)) {
        return prev.filter(item => item !== name);
      } else {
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

  const openEdit = (e: React.MouseEvent, space: ParkingSpace) => {
    e.stopPropagation(); // Avoid triggering open modal
    setEditingSpace(space);
    setEditTitle(space.title || '');
    setEditPrice(space.pricePerHour.toString());
    setEditStatus(space.status);
    setEditAmenities(parseAmenities(space.features));
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this listing?")) return;
    try {
      await apiClient.delete(`/parking-spaces/${id}`);
      setSpaces(prev => prev.filter(s => s.id !== id));
      if (selectedSpaceModal?.id === id) {
        setSelectedSpaceModal(null);
      }
      setEditingSpace(null);
    } catch (err) {
      console.error(err);
      alert("Delete failed.");
    }
  };

  // Filter & Search Logic
  const filteredSpaces = spaces.filter(s => {
    const matchesSearch = (s.title || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (s.address || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = filterType === 'ALL' || s.type === filterType;
    const matchesPrice = !filterMaxPrice || s.pricePerHour <= parseFloat(filterMaxPrice);
    
    const spaceAmenities = parseAmenities(s.features);
    const matchesAmenity = filterAmenity === 'ALL' || spaceAmenities.some(a => a.toLowerCase().includes(filterAmenity.toLowerCase()));
    
    return matchesSearch && matchesType && matchesPrice && matchesAmenity;
  });

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-200 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-600 text-white rounded-xl shadow-sm">
              <Building size={26} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
                My Parking Spaces
              </h1>
              <p className="text-sm text-gray-500 mt-0.5">
                Manage your published spaces, view amenities, booking history, and monitor reviews.
              </p>
            </div>
          </div>
        </div>

        {/* Link to Sub-page: Add New Space */}
        <Link to="/owner/parking/new">
          <Button variant="emerald" size="default" className="shadow-sm font-bold">
            <PlusCircle size={18} />
            <span>Add New Space</span>
          </Button>
        </Link>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-5 rounded-2xl shadow-2xs border border-gray-200/90 flex flex-col md:flex-row gap-4 items-end">
        <div className="flex-1 w-full relative">
          <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Search Spaces</label>
          <div className="relative">
            <SearchIcon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search by space title or address..." 
              value={searchQuery} 
              onChange={e => setSearchQuery(e.target.value)} 
              className="w-full pl-9 pr-3 py-2.5 bg-gray-50/70 border border-gray-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white transition-all shadow-2xs" 
            />
          </div>
        </div>

        <div className="w-full md:w-44">
          <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Space Type</label>
          <Select 
            value={filterType} 
            onChange={e => setFilterType(e.target.value)}
          >
            <option value="ALL">All Types</option>
            <option value="DRIVEWAY">Driveway</option>
            <option value="GARAGE">Garage</option>
            <option value="COMMERCIAL_LOT">Commercial Lot</option>
            <option value="STREET">Street Spot</option>
          </Select>
        </div>

        <div className="w-full md:w-48">
          <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Feature / Amenity</label>
          <Select 
            value={filterAmenity} 
            onChange={e => setFilterAmenity(e.target.value)}
          >
            <option value="ALL">All Amenities</option>
            <option value="EV Charging">⚡ EV Charging</option>
            <option value="Covered">☂️ Covered Space</option>
            <option value="Uncovered">☀️ Uncovered Space</option>
            <option value="CCTV">🛡️ CCTV Monitored</option>
            <option value="Paved">🛣️ Paved Surface</option>
            <option value="Gated">🔒 Gated Access</option>
            <option value="24/7">🕒 24/7 Access</option>
          </Select>
        </div>

        <div className="w-full md:w-36 relative">
          <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Max Price</label>
          <div className="relative">
            <Filter size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              type="number" 
              placeholder="Any price" 
              value={filterMaxPrice} 
              onChange={e => setFilterMaxPrice(e.target.value)} 
              className="w-full pl-9 pr-3 py-2.5 bg-gray-50/70 border border-gray-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white shadow-2xs" 
            />
          </div>
        </div>
      </div>

      {/* Published Spaces Grid */}
      <div>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <span>Your Listed Spaces</span>
            <span className="bg-emerald-100 text-emerald-800 text-xs font-bold py-0.5 px-2.5 rounded-full">
              {filteredSpaces.length}
            </span>
          </h2>
          <p className="text-xs text-gray-400">Click any space to view past bookings, future bookings & reviews</p>
        </div>
        
        {isLoadingSpaces ? (
          <div className="p-16 text-center bg-white rounded-2xl border border-gray-200">
            <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-sm font-medium text-gray-500">Loading your spaces...</p>
          </div>
        ) : filteredSpaces.length === 0 ? (
          <div className="bg-white border-2 border-dashed border-gray-300 p-16 text-center rounded-2xl shadow-sm space-y-4">
            <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto">
              <MapPin size={32} />
            </div>
            <div className="max-w-md mx-auto">
              <h3 className="text-lg font-bold text-gray-900">No parking spaces found</h3>
              <p className="text-sm text-gray-500 mt-1">
                You haven't listed any spaces yet, or no spaces match your current search filters.
              </p>
            </div>
            <Link
              to="/owner/parking/new"
              className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2.5 rounded-xl shadow-sm text-sm transition-all"
            >
              <PlusCircle size={18} />
              List Your First Space
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSpaces.map(s => {
              const amenities = parseAmenities(s.features);
              return (
                <Card 
                  key={s.id} 
                  hoverEffect={true}
                  onClick={() => handleOpenSpaceDetails(s)}
                  className="p-6 cursor-pointer flex flex-col group relative overflow-hidden border-gray-200/90 shadow-2xs hover:border-emerald-300"
                >
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-600 group-hover:h-1.5 transition-all"></div>

                  <div className="flex justify-between items-start mb-2.5 pt-1">
                    <div>
                      <h3 className="font-bold text-lg text-gray-900 leading-tight group-hover:text-emerald-700 transition-colors line-clamp-1">
                        {s.title || s.type}
                      </h3>
                      <div className="mt-1">
                        <Badge variant="outline" className="text-[10px] uppercase font-bold tracking-wider">
                          {s.type}
                        </Badge>
                      </div>
                    </div>
                    
                    <button 
                      onClick={(e) => openEdit(e, s)} 
                      className="text-gray-400 hover:text-blue-600 bg-gray-50 hover:bg-blue-50 p-2 rounded-xl flex items-center transition-colors cursor-pointer"
                      title="Edit listing details"
                    >
                      <Edit2 size={15} />
                    </button>
                  </div>
                  
                  <p className="text-xs text-gray-600 mb-3 line-clamp-2">
                    {s.address || "Address not provided"}
                  </p>

                  {/* Amenities / Features Badges Preview on Card */}
                  {amenities.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {amenities.slice(0, 3).map(a => (
                        <AmenityBadge key={a} name={a} size="sm" variant="gray" />
                      ))}
                      {amenities.length > 3 && (
                        <span className="text-[10px] font-semibold text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded-md border border-gray-200">
                          +{amenities.length - 3} more
                        </span>
                      )}
                    </div>
                  )}
                  
                  <div className="pt-4 border-t border-gray-100 flex justify-between items-end mt-auto">
                    <div>
                      <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-0.5">Rate</p>
                      <p className="text-xl font-extrabold text-gray-900">
                        ${(s.pricePerHour || 50).toFixed(2)}
                        <span className="text-xs text-gray-500 font-normal">/hr</span>
                      </p>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Badge variant={s.status === 'PUBLISHED' ? 'emerald' : 'secondary'} className="uppercase text-[10px]">
                        {s.status}
                      </Badge>
                      <span className="p-1 rounded-full text-gray-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all">
                        <ChevronRight size={18} />
                      </span>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Shared Space Details Mini Page Modal */}
      <SpaceDetailsModal
        space={selectedSpaceModal}
        isOpen={selectedSpaceModal !== null}
        onClose={() => setSelectedSpaceModal(null)}
      />

      {/* Edit Listing Modal with Amenities Support */}
      {editingSpace && (
        <div className="fixed inset-0 z-[1300] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-2xl w-full max-w-lg relative border border-gray-100 max-h-[90vh] overflow-y-auto">
            <button onClick={() => setEditingSpace(null)} className="absolute top-5 right-5 text-gray-400 hover:text-gray-800 bg-gray-100 p-2 rounded-full">
              <X size={18} />
            </button>
            <h2 className="text-xl font-bold mb-4 text-gray-900">Edit Listing</h2>
            <form onSubmit={saveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Title</label>
                <input type="text" value={editTitle} onChange={e => setEditTitle(e.target.value)} className="w-full border border-gray-200 bg-gray-50 rounded-xl p-3 text-sm focus:ring-2 focus:ring-emerald-500 focus:bg-white" />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Hourly Price ($)</label>
                <input type="number" step="0.5" value={editPrice} onChange={e => setEditPrice(e.target.value)} className="w-full border border-gray-200 bg-gray-50 rounded-xl p-3 text-sm focus:ring-2 focus:ring-emerald-500 focus:bg-white" />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Status</label>
                <select value={editStatus} onChange={e => setEditStatus(e.target.value)} className="w-full border border-gray-200 bg-gray-50 rounded-xl p-3 text-sm focus:ring-2 focus:ring-emerald-500 focus:bg-white">
                  <option value="PUBLISHED">PUBLISHED</option>
                  <option value="DRAFT">DRAFT</option>
                  <option value="DEACTIVATED">DEACTIVATED</option>
                </select>
              </div>

              {/* Edit Amenities Toggles */}
              <div className="pt-2">
                <label className="block text-xs font-bold text-gray-700 uppercase mb-2">Amenities & Features</label>
                <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                  {AVAILABLE_AMENITIES.map(amenity => {
                    const isSelected = editAmenities.includes(amenity.name);
                    return (
                      <button
                        type="button"
                        key={amenity.id}
                        onClick={() => toggleEditAmenity(amenity.name)}
                        className={`flex items-center gap-2 p-2 rounded-xl border text-xs font-medium text-left transition-all ${
                          isSelected
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                            : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        <div className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${
                          isSelected ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-gray-300'
                        }`}>
                          {isSelected && <Check size={10} strokeWidth={3} />}
                        </div>
                        <span className="truncate">{amenity.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-between items-center pt-4 border-t border-gray-100">
                <Button 
                  type="button" 
                  variant="destructive" 
                  size="sm" 
                  onClick={() => handleDelete(editingSpace.id)}
                >
                  Delete Listing
                </Button>
                <Button 
                  type="submit" 
                  variant="emerald" 
                  size="default" 
                  className="font-bold shadow-md shadow-emerald-500/25"
                >
                  <Check size={18} /> Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
