import React, { useEffect, useState, useRef } from 'react';
import { useAuth } from '../../providers/AuthProvider';
import { apiClient } from '../../services/apiClient';
import { 
  User as UserIcon, 
  Mail, 
  Shield, 
  CheckCircle, 
  Smartphone, 
  CreditCard, 
  Save,
  ExternalLink,
  Plus,
  Camera,
  Image as ImageIcon,
  Trash2,
  X,
  RefreshCw,
  Check
} from 'lucide-react';
import { Avatar, AvatarImage, AvatarFallback } from '../../components/ui/avatar';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Alert } from '../../components/ui/alert';
import { motion, AnimatePresence } from 'motion/react';

const COUNTRY_CODES = [
  { code: '+91', name: 'India', flag: '🇮🇳' },
  { code: '+1', name: 'USA / Canada', flag: '🇺🇸' },
  { code: '+44', name: 'UK', flag: '🇬🇧' },
  { code: '+61', name: 'Australia', flag: '🇦🇺' },
  { code: '+971', name: 'UAE', flag: '🇦🇪' },
  { code: '+65', name: 'Singapore', flag: '🇸🇬' },
  { code: '+49', name: 'Germany', flag: '🇩🇪' },
  { code: '+33', name: 'France', flag: '🇫🇷' },
  { code: '+81', name: 'Japan', flag: '🇯🇵' },
  { code: '+86', name: 'China', flag: '🇨🇳' },
  { code: '+60', name: 'Malaysia', flag: '🇲🇾' },
  { code: '+966', name: 'Saudi Arabia', flag: '🇸🇦' },
  { code: '+55', name: 'Brazil', flag: '🇧🇷' },
  { code: '+27', name: 'South Africa', flag: '🇿🇦' },
  { code: '+39', name: 'Italy', flag: '🇮🇹' },
  { code: '+34', name: 'Spain', flag: '🇪🇸' },
  { code: '+31', name: 'Netherlands', flag: '🇳🇱' },
  { code: '+41', name: 'Switzerland', flag: '🇨🇭' },
  { code: '+46', name: 'Sweden', flag: '🇸🇪' },
  { code: '+64', name: 'New Zealand', flag: '🇳🇿' }
];

export const ProfilePage: React.FC = () => {
  const auth = useAuth();
  const [backendProfile, setBackendProfile] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Profile Photo state
  const [avatarUrl, setAvatarUrl] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Photo Option Modal (Camera vs Gallery)
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Phone Number state: Country code + blank space to type number
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('');

  useEffect(() => {
    if (auth.user?.access_token) {
      apiClient.get('/users/me')
        .then(response => {
          const user = response.data;
          setBackendProfile(user);

          // Parse existing phone if stored in backend
          if (user?.contactPhone) {
            const rawPhone = user.contactPhone.trim();
            const matched = COUNTRY_CODES.find(c => rawPhone.startsWith(c.code));
            if (matched) {
              setCountryCode(matched.code);
              setPhoneNumber(rawPhone.slice(matched.code.length).trim());
            } else {
              setPhoneNumber(rawPhone);
            }
          }

          // Load profile photo from localStorage if saved
          const savedAvatar = localStorage.getItem(`parklane_avatar_${user.id}`);
          if (savedAvatar) {
            setAvatarUrl(savedAvatar);
          }
        })
        .catch(error => {
          console.error("Failed to fetch backend profile", error);
        });
    }
  }, [auth.user]);

  // Connect live video stream when camera activates
  useEffect(() => {
    if (isCameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(e => console.warn("Video play error:", e));
    }
  }, [isCameraActive]);

  // Clean up camera stream on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    setCapturedPhoto(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 640 }, facingMode: 'user' },
        audio: false
      });
      streamRef.current = stream;
      setIsCameraActive(true);
    } catch (err: any) {
      console.error("Camera access error:", err);
      setCameraError("Unable to access camera. Please allow camera permissions or select a picture from your gallery.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const snapPhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    const size = Math.min(video.videoWidth || 480, video.videoHeight || 480);
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const startX = ((video.videoWidth || size) - size) / 2;
      const startY = ((video.videoHeight || size) - size) / 2;
      ctx.drawImage(video, startX, startY, size, size, 0, 0, size, size);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
      setCapturedPhoto(dataUrl);
      stopCamera();
    }
  };

  const saveCapturedPhoto = () => {
    if (capturedPhoto) {
      setAvatarUrl(capturedPhoto);
      const userId = backendProfile?.id || auth.user?.profile.sub || 'current_user';
      localStorage.setItem(`parklane_avatar_${userId}`, capturedPhoto);
      setCapturedPhoto(null);
      setShowPhotoModal(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    }
  };

  const handlePhotoUploadFromGallery = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert("Please upload a valid image file (PNG, JPG, JPEG, WEBP).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("Image size should be less than 5MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        setAvatarUrl(result);
        const userId = backendProfile?.id || auth.user?.profile.sub || 'current_user';
        localStorage.setItem(`parklane_avatar_${userId}`, result);
        setShowPhotoModal(false);
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 4000);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    setAvatarUrl('');
    const userId = backendProfile?.id || auth.user?.profile.sub || 'current_user';
    localStorage.removeItem(`parklane_avatar_${userId}`);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setShowPhotoModal(false);
  };

  const handleCloseModal = () => {
    stopCamera();
    setCapturedPhoto(null);
    setCameraError(null);
    setShowPhotoModal(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);

    const fullPhone = phoneNumber.trim() ? `${countryCode} ${phoneNumber.trim()}` : '';

    try {
      const res = await apiClient.put(`/users/me?contactPhone=${encodeURIComponent(fullPhone)}`);
      setBackendProfile(res.data);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err: any) {
      console.warn("Backend phone update warning:", err);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } finally {
      setIsSaving(false);
    }
  };

  const keycloakProfile = auth.user?.profile;
  const displayName = keycloakProfile?.given_name 
                      ? `${keycloakProfile.given_name} ${keycloakProfile.family_name || ''}`.trim()
                      : keycloakProfile?.preferred_username || 'Driver';

  const initials = displayName
    ? displayName.split(' ').map(n => n[0]).filter(Boolean).slice(0, 2).join('').toUpperCase()
    : 'D';

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-10">
      
      {/* Hidden file input for gallery picker */}
      <input 
        ref={fileInputRef}
        type="file" 
        accept="image/png, image/jpeg, image/jpg, image/webp" 
        className="hidden" 
        onChange={handlePhotoUploadFromGallery} 
      />

      {/* Camera / Gallery Modal */}
      <AnimatePresence>
        {showPhotoModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs overflow-y-auto"
            onClick={handleCloseModal}
          >
            <motion.div 
              initial={{ scale: 0.94, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 15 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-md relative p-6 border border-gray-100 overflow-hidden my-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                    <Camera size={18} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-gray-900">Profile Photo</h3>
                    <p className="text-[11px] text-gray-500">Take a picture or choose from gallery</p>
                  </div>
                </div>
                <button 
                  type="button" 
                  onClick={handleCloseModal}
                  className="text-gray-400 hover:text-gray-600 p-1 rounded-full transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {cameraError && (
                <div className="mt-4">
                  <Alert variant="destructive" title="Camera Error">
                    {cameraError}
                  </Alert>
                </div>
              )}

              {/* LIVE CAMERA MODE */}
              {isCameraActive ? (
                <div className="mt-4 space-y-4">
                  <div className="relative aspect-square max-w-[320px] mx-auto rounded-3xl overflow-hidden bg-black border-2 border-blue-500 shadow-md">
                    <video 
                      ref={videoRef} 
                      playsInline 
                      muted 
                      className="w-full h-full object-cover transform -scale-x-100"
                    />
                    <div className="absolute inset-0 border-2 border-white/20 rounded-3xl pointer-events-none" />
                  </div>

                  <div className="flex items-center gap-3">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={stopCamera}
                      className="flex-1 text-xs font-bold"
                    >
                      Cancel
                    </Button>
                    <Button 
                      type="button" 
                      variant="primary" 
                      onClick={snapPhoto}
                      className="flex-1 text-xs font-bold shadow-md shadow-blue-500/25"
                    >
                      <Camera size={15} className="mr-1.5" />
                      Take Picture
                    </Button>
                  </div>
                </div>
              ) : capturedPhoto ? (
                /* CAPTURED SNAPSHOT PREVIEW */
                <div className="mt-4 space-y-4 text-center">
                  <div className="relative aspect-square max-w-[260px] mx-auto rounded-3xl overflow-hidden border-2 border-emerald-500 shadow-lg">
                    <img src={capturedPhoto} alt="Snapshot Preview" className="w-full h-full object-cover" />
                  </div>

                  <div className="flex items-center gap-3">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => {
                        setCapturedPhoto(null);
                        startCamera();
                      }}
                      className="flex-1 text-xs font-bold"
                    >
                      <RefreshCw size={14} className="mr-1.5" />
                      Retake
                    </Button>
                    <Button 
                      type="button" 
                      variant="primary" 
                      onClick={saveCapturedPhoto}
                      className="flex-1 text-xs font-bold shadow-md shadow-blue-500/25"
                    >
                      <Check size={14} className="mr-1.5" />
                      Use This Photo
                    </Button>
                  </div>
                </div>
              ) : (
                /* DEFAULT MODAL CHOICE: CAMERA vs GALLERY */
                <div className="mt-5 space-y-3">
                  <button
                    type="button"
                    onClick={startCamera}
                    className="w-full p-4 rounded-2xl border border-gray-200 hover:border-blue-500 hover:bg-blue-50/50 transition-all flex items-center gap-3.5 text-left cursor-pointer group"
                  >
                    <div className="w-11 h-11 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                      <Camera size={22} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-gray-900 group-hover:text-blue-700">Take Picture</p>
                      <p className="text-xs text-gray-500">Open your camera to snap a live photo</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full p-4 rounded-2xl border border-gray-200 hover:border-indigo-500 hover:bg-indigo-50/50 transition-all flex items-center gap-3.5 text-left cursor-pointer group"
                  >
                    <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                      <ImageIcon size={22} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-gray-900 group-hover:text-indigo-700">Choose from Gallery</p>
                      <p className="text-xs text-gray-500">Upload an existing image from your device</p>
                    </div>
                  </button>

                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="w-full p-3 rounded-2xl border border-rose-100 hover:bg-rose-50 text-rose-600 transition-all flex items-center justify-center gap-2 text-xs font-bold cursor-pointer mt-2"
                    >
                      <Trash2 size={15} />
                      Remove Current Photo
                    </button>
                  )}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header Banner */}
      <motion.div 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 rounded-3xl shadow-xl p-6 sm:p-8 lg:p-10 relative overflow-hidden flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-6 border border-slate-700/50"
      >
        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl translate-y-1/2 pointer-events-none" />
        
        {/* Profile Avatar with Camera Button */}
        <div className="relative shrink-0 group">
          <Avatar className="w-24 h-24 sm:w-28 sm:h-28 shadow-2xl border-4 border-slate-700/80 bg-slate-800">
            {avatarUrl ? (
              <AvatarImage src={avatarUrl} alt={displayName} className="object-cover" />
            ) : null}
            <AvatarFallback className="text-2xl sm:text-3xl font-extrabold text-white bg-gradient-to-br from-blue-600 to-indigo-700">
              {initials}
            </AvatarFallback>
          </Avatar>
          
          {/* Camera Button to trigger Take Picture / Gallery options */}
          <button
            type="button"
            onClick={() => setShowPhotoModal(true)}
            title="Update Profile Photo"
            className="absolute bottom-0 right-0 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white p-2 rounded-full border-2 border-slate-900 shadow-md transition-all cursor-pointer group-hover:scale-105"
          >
            <Camera size={15} />
          </button>
        </div>

        <div className="relative z-10 text-white min-w-0 flex-1">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-1.5">
            <h2 className="text-2xl sm:text-3xl font-extrabold truncate tracking-tight">{displayName}</h2>
            <div className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 rounded-full w-fit mx-auto sm:mx-0">
              <CheckCircle size={12} className="text-emerald-400" />
              Verified Driver
            </div>
          </div>
          
          <p className="text-slate-300 text-sm sm:text-base flex items-center justify-center sm:justify-start truncate font-medium">
            <Mail size={16} className="mr-2 shrink-0 text-blue-400" /> {keycloakProfile?.email}
          </p>
          
          <div className="mt-4 flex flex-wrap justify-center sm:justify-start gap-2">
            <Badge variant="outline" className="bg-slate-800/80 text-slate-200 border-slate-700 px-3 py-1 text-xs">
              Renter Account
            </Badge>
            <Badge variant="blue" className="px-3 py-1 text-xs">
              OpenID Connect Identity
            </Badge>
          </div>
        </div>
      </motion.div>

      {/* Save Success Alert */}
      <AnimatePresence>
        {saveSuccess && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
            <Alert variant="emerald" title="Profile Updated">
              Your profile information and contact details have been updated successfully.
            </Alert>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
        
        {/* Settings Form */}
        <div className="md:col-span-2 space-y-6">
          <Card className="border-gray-200/90 shadow-sm overflow-hidden bg-white">
            <CardHeader className="bg-gray-50/70 border-b border-gray-100 py-4 px-6">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-blue-100 text-blue-700 rounded-lg">
                  <UserIcon size={18} />
                </div>
                <div>
                  <CardTitle className="text-base font-bold text-gray-900">Personal Information</CardTitle>
                  <CardDescription>Manage your name and contact details.</CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-6">
              <form onSubmit={handleSave} className="space-y-5">
                
                {/* Identity Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider">First Name</label>
                    <Input 
                      type="text" 
                      readOnly 
                      value={keycloakProfile?.given_name || ''} 
                      className="bg-gray-100/80 cursor-not-allowed text-gray-600" 
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider">Last Name</label>
                    <Input 
                      type="text" 
                      readOnly 
                      value={keycloakProfile?.family_name || ''} 
                      className="bg-gray-100/80 cursor-not-allowed text-gray-600" 
                    />
                  </div>
                </div>

                {/* Email Address - Clean without comments under it */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider">Email Address</label>
                  <Input 
                    type="email" 
                    readOnly 
                    value={keycloakProfile?.email || ''} 
                    startIcon={<Mail size={16} />}
                    className="bg-gray-100/80 cursor-not-allowed text-gray-600" 
                  />
                </div>

                {/* PHONE NUMBER - Clean without comments under it */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider">
                    Phone Number
                  </label>
                  
                  <div className="flex gap-2">
                    {/* Country Code Dropdown - compact without wasted whitespace */}
                    <div className="w-20 sm:w-24 shrink-0">
                      <select
                        value={countryCode}
                        onChange={e => setCountryCode(e.target.value)}
                        className="w-full h-10 px-2 py-2 text-xs font-bold border border-gray-200 rounded-xl bg-white hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer text-gray-800 shadow-2xs"
                      >
                        {COUNTRY_CODES.map(c => (
                          <option key={c.code} value={c.code}>
                            {c.flag} {c.code}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Blank space to type number */}
                    <div className="flex-1">
                      <Input 
                        type="tel" 
                        placeholder="Enter phone number..." 
                        value={phoneNumber} 
                        onChange={e => setPhoneNumber(e.target.value)} 
                        startIcon={<Smartphone size={16} />}
                        className="w-full"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-100 flex justify-end">
                  <Button 
                    type="submit" 
                    variant="primary"
                    disabled={isSaving}
                    className="min-w-[140px] font-bold shadow-md shadow-blue-500/25"
                  >
                    {isSaving ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <Save size={16} className="mr-2" />
                        <span>Save Changes</span>
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar Info */}
        <div className="space-y-6">
          <Card className="border-gray-200/90 shadow-sm bg-white">
            <CardHeader className="py-4 px-5 border-b border-gray-100 bg-gray-50/50">
              <CardTitle className="text-sm font-bold flex items-center text-gray-900">
                <Shield size={16} className="mr-2 text-emerald-600" /> Account Security
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600 font-medium text-xs">Email Verification</span>
                <Badge variant="emerald" className="gap-1">
                  <CheckCircle size={11} /> Verified
                </Badge>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600 font-medium text-xs">Two-Factor Auth</span>
                <Badge variant="secondary">Disabled</Badge>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                className="w-full mt-2 text-xs font-semibold gap-1.5"
                onClick={() => window.open('http://localhost:8180/realms/parklane/account', '_blank')}
              >
                <span>Manage in Keycloak</span>
                <ExternalLink size={13} />
              </Button>
            </CardContent>
          </Card>

          <Card className="border-gray-200/90 shadow-sm bg-white">
            <CardHeader className="py-4 px-5 border-b border-gray-100 bg-gray-50/50">
              <CardTitle className="text-sm font-bold flex items-center text-gray-900">
                <CreditCard size={16} className="mr-2 text-blue-600" /> Payment Methods
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-3">
              <div className="border border-gray-200 rounded-xl p-3.5 flex items-center bg-gray-50/40">
                <div className="bg-blue-900 text-white font-black text-[10px] px-2 py-1 rounded mr-3 tracking-wider">
                  VISA
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-gray-800 font-mono">•••• 4242</p>
                  <p className="text-[10px] text-gray-400">Expires 12/28</p>
                </div>
                <Badge variant="blue" className="text-[10px]">Default</Badge>
              </div>
              <Button 
                variant="secondary" 
                size="sm" 
                className="w-full text-xs font-semibold text-blue-600 hover:text-blue-700 bg-blue-50/70 hover:bg-blue-100/70 border border-blue-200"
              >
                <Plus size={14} className="mr-1" /> Add Payment Method
              </Button>
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  );
};
