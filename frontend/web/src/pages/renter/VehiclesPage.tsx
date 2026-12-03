import React, { useEffect, useState } from 'react';
import { useAuth } from '../../providers/AuthProvider';
import { apiClient } from '../../services/apiClient';
import { 
  Car, 
  Trash2, 
  PlusCircle, 
  CheckCircle2, 
  AlertCircle, 
  ShieldCheck, 
  User, 
  Phone, 
  Mail, 
  X, 
  Sparkles,
  Info
} from 'lucide-react';
import { 
  VEHICLE_TYPE_CATALOG, 
  OWNERSHIP_TYPES, 
  formatPlateNumber, 
  isValidPlateNumber,
  type VehicleTypeOption
} from '../../constants/vehicleCatalog';
import { Button } from '../../components/ui/button';
import { Card, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Alert } from '../../components/ui/alert';
import { motion, AnimatePresence } from 'motion/react';

export interface Vehicle {
  id: string;
  plateReference: string;
  type: string;
  brandName?: string;
  modelName?: string;
  ownerName?: string;
  ownerPhone?: string;
  ownerEmail?: string;
  ownershipType?: string;
  lengthCm: number;
  widthCm: number;
}

export const VehiclesPage: React.FC = () => {
  const auth = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Form Fields - Vehicle Details
  const [vehicleType, setVehicleType] = useState<string>('');
  const [brandName, setBrandName] = useState<string>('');
  const [customBrand, setCustomBrand] = useState<string>('');
  const [modelName, setModelName] = useState<string>('');
  const [customModel, setCustomModel] = useState<string>('');
  const [plateReference, setPlateReference] = useState<string>('');

  // Form Fields - Vehicle Owner Details
  const [ownerName, setOwnerName] = useState<string>('');
  const [ownerPhone, setOwnerPhone] = useState<string>('');
  const [ownerEmail, setOwnerEmail] = useState<string>('');
  const [ownershipType, setOwnershipType] = useState<string>('Self-Owned');
  const [customOwnership, setCustomOwnership] = useState<string>('');

  // Field-level error messages
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (auth.user?.access_token) {
      fetchVehicles();
      // Pre-fill owner details if profile info exists
      apiClient.get('/users/me')
        .then(res => {
          if (res.data?.contactEmail && !ownerEmail) {
            setOwnerEmail(res.data.contactEmail);
          }
        })
        .catch(() => {});
    }
  }, [auth.user]);

  const fetchVehicles = () => {
    setIsLoading(true);
    apiClient.get<Vehicle[]>('/vehicles')
      .then(res => {
        setVehicles(res.data);
      })
      .catch(err => {
        console.error("Failed to fetch vehicles:", err);
        setErrorMessage("Could not load your garage vehicles. Please refresh.");
      })
      .finally(() => setIsLoading(false));
  };

  // Find currently selected vehicle type metadata
  const selectedTypeConfig: VehicleTypeOption | undefined = VEHICLE_TYPE_CATALOG.find(
    t => t.value === vehicleType
  );

  // Dynamic brands list
  const availableBrands = selectedTypeConfig?.brands || [];

  // Dynamic models list
  const selectedBrandConfig = availableBrands.find(b => b.name === brandName);
  const availableModels = selectedBrandConfig?.models || [];

  // Handle vehicle type change (resets brand & model)
  const handleTypeChange = (newType: string) => {
    setVehicleType(newType);
    setBrandName('');
    setCustomBrand('');
    setModelName('');
    setCustomModel('');
    if (errors.vehicleType) {
      setErrors(prev => ({ ...prev, vehicleType: '' }));
    }
  };

  // Handle brand change (resets model)
  const handleBrandChange = (newBrand: string) => {
    setBrandName(newBrand);
    if (newBrand !== 'Other') {
      setCustomBrand('');
    }
    setModelName('');
    setCustomModel('');
    if (errors.brandName) {
      setErrors(prev => ({ ...prev, brandName: '' }));
    }
  };

  // Reset form
  const resetForm = () => {
    setVehicleType('');
    setBrandName('');
    setCustomBrand('');
    setModelName('');
    setCustomModel('');
    setPlateReference('');
    setOwnerName('');
    setOwnerPhone('');
    setOwnerEmail('');
    setOwnershipType('Self-Owned');
    setCustomOwnership('');
    setErrors({});
    setErrorMessage(null);
  };

  // Form Validation
  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!vehicleType) {
      newErrors.vehicleType = 'Please select a vehicle type';
    }

    if (!brandName) {
      newErrors.brandName = 'Please select a brand name';
    } else if (brandName === 'Other' && !customBrand.trim()) {
      newErrors.customBrand = 'Please enter custom brand name';
    }

    if (!modelName) {
      newErrors.modelName = 'Please select a model name';
    } else if (modelName === 'Other' && !customModel.trim()) {
      newErrors.customModel = 'Please enter custom model name';
    }

    const trimmedPlate = plateReference.trim();
    if (!trimmedPlate) {
      newErrors.plateReference = 'Vehicle number plate is required';
    } else if (!isValidPlateNumber(trimmedPlate)) {
      newErrors.plateReference = 'Enter a valid registration number (e.g. KL-01-AB-1234 or KA01AB1234)';
    }

    if (!ownerName.trim()) {
      newErrors.ownerName = 'Owner full name is required';
    }

    const phoneRegex = /^[+]?[(]?[0-9]{1,4}[)]?[-\s./0-9]{7,15}$/;
    if (!ownerPhone.trim()) {
      newErrors.ownerPhone = 'Owner contact phone number is required';
    } else if (!phoneRegex.test(ownerPhone.trim())) {
      newErrors.ownerPhone = 'Enter a valid phone number with optional country code';
    }

    if (ownerEmail.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(ownerEmail.trim())) {
        newErrors.ownerEmail = 'Enter a valid email address';
      }
    }

    if (ownershipType === 'Other' && !customOwnership.trim()) {
      newErrors.customOwnership = 'Specify the ownership type';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    const finalBrand = brandName === 'Other' ? customBrand.trim() : brandName;
    const finalModel = modelName === 'Other' ? customModel.trim() : modelName;
    const finalOwnership = ownershipType === 'Other' ? customOwnership.trim() : ownershipType;
    const normalizedPlate = formatPlateNumber(plateReference);

    const length = selectedTypeConfig?.lengthCm || 450;
    const width = selectedTypeConfig?.widthCm || 180;

    const payload = {
      plateReference: normalizedPlate,
      type: vehicleType,
      brandName: finalBrand,
      modelName: finalModel,
      ownerName: ownerName.trim(),
      ownerPhone: ownerPhone.trim(),
      ownerEmail: ownerEmail.trim() || undefined,
      ownershipType: finalOwnership,
      lengthCm: length,
      widthCm: width
    };

    try {
      const res = await apiClient.post<Vehicle>('/vehicles', payload);
      setVehicles(prev => [res.data, ...prev]);
      setSuccessMessage(`Vehicle ${normalizedPlate} successfully registered in your garage!`);
      resetForm();
      setIsFormOpen(false);
      setTimeout(() => setSuccessMessage(null), 5000);
    } catch (err: any) {
      console.error("Error saving vehicle:", err);
      const apiMsg = err.response?.data?.message || err.response?.data?.error;
      setErrorMessage(apiMsg || "Failed to register vehicle. Please check inputs and try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (vehicleId: string, plate: string) => {
    if (!window.confirm(`Are you sure you want to remove vehicle ${plate} from your garage?`)) {
      return;
    }

    try {
      await apiClient.delete(`/vehicles/${vehicleId}`);
      setVehicles(prev => prev.filter(v => v.id !== vehicleId));
      setSuccessMessage(`Vehicle ${plate} has been removed.`);
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      console.error("Error removing vehicle:", err);
      setErrorMessage("Could not remove vehicle. Please try again.");
    }
  };

  const getTypeMeta = (typeVal: string) => {
    return VEHICLE_TYPE_CATALOG.find(t => t.value === typeVal) || {
      value: typeVal,
      label: typeVal.replace('_', ' '),
      icon: '🚗',
      category: 'Vehicle',
      lengthCm: 450,
      widthCm: 180
    };
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-200 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600 text-white rounded-xl shadow-sm">
              <Car size={26} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
                My Vehicles
              </h1>
              <p className="text-sm sm:text-base text-gray-500 mt-0.5">
                Manage your registered vehicles in one place.
              </p>
            </div>
          </div>
        </div>

        {!isFormOpen && (
          <Button
            variant="primary"
            size="default"
            onClick={() => {
              setIsFormOpen(true);
              setErrorMessage(null);
            }}
            className="font-bold shadow-md shadow-blue-500/25"
          >
            <PlusCircle size={18} className="mr-2" />
            Add Vehicle
          </Button>
        )}
      </div>

      {/* Global Alerts */}
      <AnimatePresence>
        {successMessage && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
            <Alert variant="emerald" title="Success">
              {successMessage}
            </Alert>
          </motion.div>
        )}

        {errorMessage && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
            <Alert variant="destructive" title="Error">
              {errorMessage}
            </Alert>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Vehicle Registration Card / Form */}
      <AnimatePresence>
        {isFormOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -12 }} 
            animate={{ opacity: 1, y: 0 }} 
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
          >
            <Card className="border-gray-200/90 shadow-sm overflow-hidden">
              <CardHeader className="px-6 py-4 bg-gray-50/70 border-b border-gray-100 flex flex-row justify-between items-center">
                <div className="flex items-center gap-2">
                  <Sparkles size={18} className="text-blue-600" />
                  <CardTitle className="text-lg">Add New Vehicle</CardTitle>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setIsFormOpen(false);
                    resetForm();
                  }}
                  className="text-gray-400 hover:text-gray-600 h-8 w-8 p-0"
                  title="Close form"
                >
                  <X size={18} />
                </Button>
              </CardHeader>

              <form onSubmit={handleAddVehicle} className="p-6 sm:p-8 space-y-8">
            
            {/* Section 1: Vehicle Details */}
            <div className="space-y-5">
              <div className="border-b border-gray-100 pb-2">
                <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-xs flex items-center justify-center font-bold">1</span>
                  Vehicle Information
                </h3>
                <p className="text-xs text-gray-500 ml-8">Specify vehicle categorization and registration details.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
                
                {/* Field 1: Vehicle Type */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                    Vehicle Type <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={vehicleType}
                    onChange={e => handleTypeChange(e.target.value)}
                    className={`w-full rounded-xl bg-gray-50 border ${errors.vehicleType ? 'border-rose-400 bg-rose-50/30' : 'border-gray-200'} p-3 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none transition-all shadow-sm`}
                  >
                    <option value="">Select Vehicle Type</option>
                    {VEHICLE_TYPE_CATALOG.map(t => (
                      <option key={t.value} value={t.value}>
                        {t.icon} {t.label} ({t.category})
                      </option>
                    ))}
                  </select>
                  {errors.vehicleType && (
                    <p className="text-xs text-rose-500 font-medium flex items-center gap-1 mt-1">
                      <AlertCircle size={12} /> {errors.vehicleType}
                    </p>
                  )}
                </div>

                {/* Field 2: Vehicle Brand Name */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                    Brand Name <span className="text-rose-500">*</span>
                  </label>
                  <select
                    disabled={!vehicleType}
                    value={brandName}
                    onChange={e => handleBrandChange(e.target.value)}
                    className={`w-full rounded-xl bg-gray-50 border ${errors.brandName ? 'border-rose-400 bg-rose-50/30' : 'border-gray-200'} p-3 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none transition-all shadow-sm disabled:opacity-50 disabled:bg-gray-100 disabled:cursor-not-allowed`}
                  >
                    <option value="">
                      {vehicleType ? 'Select Brand' : 'Select Vehicle Type First'}
                    </option>
                    {availableBrands.map(b => (
                      <option key={b.name} value={b.name}>{b.name}</option>
                    ))}
                  </select>
                  {errors.brandName && (
                    <p className="text-xs text-rose-500 font-medium flex items-center gap-1 mt-1">
                      <AlertCircle size={12} /> {errors.brandName}
                    </p>
                  )}

                  {brandName === 'Other' && (
                    <div className="pt-2">
                      <input
                        type="text"
                        placeholder="Enter custom manufacturer / brand"
                        value={customBrand}
                        onChange={e => setCustomBrand(e.target.value)}
                        className={`w-full rounded-xl bg-gray-50 border ${errors.customBrand ? 'border-rose-400' : 'border-gray-200'} p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all`}
                      />
                      {errors.customBrand && (
                        <p className="text-xs text-rose-500 font-medium mt-1">{errors.customBrand}</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Field 3: Vehicle Model Name */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                    Model Name <span className="text-rose-500">*</span>
                  </label>
                  <select
                    disabled={!brandName}
                    value={modelName}
                    onChange={e => {
                      setModelName(e.target.value);
                      if (errors.modelName) setErrors(prev => ({ ...prev, modelName: '' }));
                    }}
                    className={`w-full rounded-xl bg-gray-50 border ${errors.modelName ? 'border-rose-400 bg-rose-50/30' : 'border-gray-200'} p-3 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none transition-all shadow-sm disabled:opacity-50 disabled:bg-gray-100 disabled:cursor-not-allowed`}
                  >
                    <option value="">
                      {brandName ? 'Select Model' : 'Select Brand First'}
                    </option>
                    {availableModels.map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                    {availableModels.length > 0 && !availableModels.includes('Other') && (
                      <option value="Other">Other</option>
                    )}
                  </select>
                  {errors.modelName && (
                    <p className="text-xs text-rose-500 font-medium flex items-center gap-1 mt-1">
                      <AlertCircle size={12} /> {errors.modelName}
                    </p>
                  )}

                  {modelName === 'Other' && (
                    <div className="pt-2">
                      <input
                        type="text"
                        placeholder="Enter custom model name"
                        value={customModel}
                        onChange={e => setCustomModel(e.target.value)}
                        className={`w-full rounded-xl bg-gray-50 border ${errors.customModel ? 'border-rose-400' : 'border-gray-200'} p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all`}
                      />
                      {errors.customModel && (
                        <p className="text-xs text-rose-500 font-medium mt-1">{errors.customModel}</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Field 4: Vehicle Number Plate */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                    Vehicle Number Plate <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Enter vehicle registration number (e.g. KL-01-AB-1234)"
                    value={plateReference}
                    onChange={e => {
                      setPlateReference(e.target.value.toUpperCase());
                      if (errors.plateReference) setErrors(prev => ({ ...prev, plateReference: '' }));
                    }}
                    className={`w-full uppercase font-mono tracking-wider rounded-xl bg-gray-50 border ${errors.plateReference ? 'border-rose-400 bg-rose-50/30' : 'border-gray-200'} p-3 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none transition-all shadow-sm`}
                  />
                  {errors.plateReference && (
                    <p className="text-xs text-rose-500 font-medium flex items-center gap-1 mt-1">
                      <AlertCircle size={12} /> {errors.plateReference}
                    </p>
                  )}
                  <p className="text-[11px] text-gray-400">
                    Registration will be normalized to standard uppercase format.
                  </p>
                </div>

              </div>

              {selectedTypeConfig && (
                <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-xl flex items-center gap-2.5 text-xs text-blue-800">
                  <Info size={16} className="text-blue-600 flex-shrink-0" />
                  <span>
                    Estimated space requirement: ~<strong>{selectedTypeConfig.lengthCm} cm</strong> length &times; <strong>{selectedTypeConfig.widthCm} cm</strong> width for parking compatibility checks.
                  </span>
                </div>
              )}
            </div>

            {/* Section 2: Vehicle Owner Details */}
            <div className="space-y-5 pt-2">
              <div className="border-b border-gray-100 pb-2">
                <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-xs flex items-center justify-center font-bold">2</span>
                  Vehicle Owner Details
                </h3>
                <p className="text-xs text-gray-500 ml-8">Owner identity and contact information for security and gate entry verification.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
                
                {/* Owner Full Name */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                    Owner Full Name <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <User size={16} className="absolute left-3.5 top-3.5 text-gray-400" />
                    <input
                      type="text"
                      placeholder="e.g. Rahul Sharma"
                      value={ownerName}
                      onChange={e => {
                        setOwnerName(e.target.value);
                        if (errors.ownerName) setErrors(prev => ({ ...prev, ownerName: '' }));
                      }}
                      className={`w-full pl-10 rounded-xl bg-gray-50 border ${errors.ownerName ? 'border-rose-400 bg-rose-50/30' : 'border-gray-200'} p-3 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none transition-all shadow-sm`}
                    />
                  </div>
                  {errors.ownerName && (
                    <p className="text-xs text-rose-500 font-medium flex items-center gap-1 mt-1">
                      <AlertCircle size={12} /> {errors.ownerName}
                    </p>
                  )}
                </div>

                {/* Owner Phone Number */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                    Owner Phone Number <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Phone size={16} className="absolute left-3.5 top-3.5 text-gray-400" />
                    <input
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={ownerPhone}
                      onChange={e => {
                        setOwnerPhone(e.target.value);
                        if (errors.ownerPhone) setErrors(prev => ({ ...prev, ownerPhone: '' }));
                      }}
                      className={`w-full pl-10 rounded-xl bg-gray-50 border ${errors.ownerPhone ? 'border-rose-400 bg-rose-50/30' : 'border-gray-200'} p-3 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none transition-all shadow-sm`}
                    />
                  </div>
                  {errors.ownerPhone && (
                    <p className="text-xs text-rose-500 font-medium flex items-center gap-1 mt-1">
                      <AlertCircle size={12} /> {errors.ownerPhone}
                    </p>
                  )}
                </div>

                {/* Owner Email Address (Optional) */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider flex justify-between">
                    <span>Owner Email Address</span>
                    <span className="text-gray-400 lowercase font-normal">optional</span>
                  </label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-3.5 top-3.5 text-gray-400" />
                    <input
                      type="email"
                      placeholder="owner@example.com"
                      value={ownerEmail}
                      onChange={e => {
                        setOwnerEmail(e.target.value);
                        if (errors.ownerEmail) setErrors(prev => ({ ...prev, ownerEmail: '' }));
                      }}
                      className={`w-full pl-10 rounded-xl bg-gray-50 border ${errors.ownerEmail ? 'border-rose-400 bg-rose-50/30' : 'border-gray-200'} p-3 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none transition-all shadow-sm`}
                    />
                  </div>
                  {errors.ownerEmail && (
                    <p className="text-xs text-rose-500 font-medium flex items-center gap-1 mt-1">
                      <AlertCircle size={12} /> {errors.ownerEmail}
                    </p>
                  )}
                </div>

                {/* Ownership Type */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                    Ownership Type <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <ShieldCheck size={16} className="absolute left-3.5 top-3.5 text-gray-400 pointer-events-none" />
                    <select
                      value={ownershipType}
                      onChange={e => setOwnershipType(e.target.value)}
                      className="w-full pl-10 rounded-xl bg-gray-50 border border-gray-200 p-3 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none transition-all shadow-sm"
                    >
                      {OWNERSHIP_TYPES.map(o => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  </div>

                  {ownershipType === 'Other' && (
                    <div className="pt-2">
                      <input
                        type="text"
                        placeholder="Specify ownership type (e.g. Leased, Rental)"
                        value={customOwnership}
                        onChange={e => setCustomOwnership(e.target.value)}
                        className={`w-full rounded-xl bg-gray-50 border ${errors.customOwnership ? 'border-rose-400' : 'border-gray-200'} p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all`}
                      />
                      {errors.customOwnership && (
                        <p className="text-xs text-rose-500 font-medium mt-1">{errors.customOwnership}</p>
                      )}
                    </div>
                  )}
                </div>

              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col-reverse sm:flex-row justify-end items-center gap-3 pt-6 border-t border-gray-100">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsFormOpen(false);
                  resetForm();
                }}
                disabled={isSubmitting}
              >
                Cancel
              </Button>

              <Button
                type="submit"
                variant="primary"
                disabled={isSubmitting}
                className="w-full sm:w-auto min-w-[140px] font-bold shadow-md shadow-blue-500/25"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    <span>Saving Vehicle...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={18} className="mr-2" />
                    <span>Save Vehicle</span>
                  </>
                )}
              </Button>
            </div>

          </form>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Vehicle List Section */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <span>Registered Vehicles</span>
            <Badge variant="blue">{vehicles.length}</Badge>
          </h2>
        </div>

        {isLoading ? (
          <div className="p-16 text-center bg-white rounded-2xl border border-gray-200">
            <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-sm font-medium text-gray-500">Loading your garage...</p>
          </div>
        ) : vehicles.length === 0 ? (
          <Card className="border-dashed border-2 border-gray-200 p-12 sm:p-16 text-center space-y-4 shadow-none bg-gray-50/40">
            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto shadow-2xs">
              <Car size={32} />
            </div>
            <div className="max-w-md mx-auto">
              <h3 className="text-lg font-bold text-gray-900">Your garage is empty</h3>
              <p className="text-sm text-gray-500 mt-1">
                Register your vehicle to find matching parking spaces and enable quick, seamless bookings.
              </p>
            </div>
            {!isFormOpen && (
              <Button
                onClick={() => setIsFormOpen(true)}
              >
                <PlusCircle size={18} className="mr-2" />
                Register Your First Vehicle
              </Button>
            )}
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {vehicles.map(v => {
              const meta = getTypeMeta(v.type);
              const title = [v.brandName, v.modelName].filter(Boolean).join(' ') || meta.label;

              return (
                <motion.div
                  key={v.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.2 }}
                >
                  <Card className="h-full flex flex-col justify-between overflow-hidden border-gray-200/90 hover:border-blue-300 hover:shadow-md transition-all group relative">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-600"></div>

                    <div className="space-y-4 pt-1 p-5">
                      {/* Header: Icon, Title & Delete */}
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex items-center gap-3">
                          <div className="text-3xl p-2.5 bg-gray-50 rounded-xl group-hover:scale-105 transition-transform border border-gray-100 shadow-2xs">
                            {meta.icon}
                          </div>
                          <div>
                            <h3 className="font-bold text-gray-900 text-base leading-snug line-clamp-1">
                              {title}
                            </h3>
                            <Badge variant="blue" className="mt-1">
                              {meta.label}
                            </Badge>
                          </div>
                        </div>

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(v.id, v.plateReference)}
                          className="text-gray-400 hover:text-rose-600 hover:bg-rose-50 h-8 w-8 p-0"
                          title="Remove vehicle"
                        >
                          <Trash2 size={16} />
                        </Button>
                      </div>

                      {/* Registration Badge */}
                      <div className="p-3 bg-gray-50/80 rounded-xl border border-gray-200/80 flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Plate</span>
                        <span className="font-mono font-bold text-gray-900 text-sm tracking-widest bg-white px-2.5 py-0.5 rounded-lg border border-gray-200 shadow-2xs">
                          {v.plateReference}
                        </span>
                      </div>

                      {/* Owner & Meta Information */}
                      <div className="space-y-2 text-xs text-gray-600 pt-1">
                        {v.ownerName && (
                          <div className="flex items-center justify-between">
                            <span className="text-gray-400 flex items-center gap-1.5">
                              <User size={13} /> Owner
                            </span>
                            <span className="font-semibold text-gray-800 line-clamp-1 max-w-[160px] text-right">
                              {v.ownerName}
                            </span>
                          </div>
                        )}

                        {v.ownershipType && (
                          <div className="flex items-center justify-between">
                            <span className="text-gray-400 flex items-center gap-1.5">
                              <ShieldCheck size={13} /> Ownership
                            </span>
                            <Badge variant="secondary" className="font-normal text-[11px]">
                              {v.ownershipType}
                            </Badge>
                          </div>
                        )}

                        {v.ownerPhone && (
                          <div className="flex items-center justify-between">
                            <span className="text-gray-400 flex items-center gap-1.5">
                              <Phone size={13} /> Phone
                            </span>
                            <span className="font-medium text-gray-700 font-mono text-[11px]">
                              {v.ownerPhone}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Card Footer: Compatibility specs */}
                    <div className="mt-auto px-5 py-3.5 border-t border-gray-100 bg-gray-50/40 flex items-center justify-between text-[11px] text-gray-500">
                      <span className="font-medium">
                        {v.lengthCm} &times; {v.widthCm} cm
                      </span>
                      <div className="flex items-center gap-1 text-emerald-600 font-semibold">
                        <CheckCircle2 size={14} />
                        <span>Ready to Park</span>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
};
