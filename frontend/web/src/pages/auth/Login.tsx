import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../../providers/AuthProvider';
import { apiClient } from '../../services/apiClient';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { 
  Car, 
  Building, 
  Lock, 
  User, 
  Mail, 
  Phone, 
  ArrowRight, 
  Eye, 
  EyeOff, 
  ShieldCheck, 
  CheckCircle2, 
  Sparkles, 
  Clock, 
  DollarSign, 
  TrendingUp, 
  AlertCircle, 
  MapPin, 
  UserPlus, 
  UserCheck,
  LogIn,
  Check,
  X as XIcon,
  Smartphone,
  RefreshCw,
  X
} from 'lucide-react';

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

export const Login: React.FC = () => {
  const auth = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Mode: 'signin' vs 'signup'
  const initialMode = searchParams.get('mode') === 'signup' ? 'signup' : 'signin';
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);

  // Portal selection: 'renter' (driver) vs 'owner' (host)
  const initialPortal = searchParams.get('portal') === 'owner' ? 'owner' : 'renter';
  const [portal, setPortal] = useState<'renter' | 'owner'>(initialPortal);

  // Sign In Form Fields
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Sign Up Form Fields (explicitly blank to prevent saved credentials occupying this space)
  const [regFullName, setRegFullName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regCountryCode, setRegCountryCode] = useState('+91');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(true);

  // Username uniqueness check state
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');

  // Status & Notification
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Password rules validation helper
  const passwordValidation = {
    hasMinLength: regPassword.length >= 8,
    hasUpper: /[A-Z]/.test(regPassword),
    hasLower: /[a-z]/.test(regPassword),
    hasSymbol: /[^a-zA-Z0-9]/.test(regPassword)
  };

  // Helper to ensure registration fields are completely cleared and not occupied by saved credentials
  const clearSignUpFields = () => {
    setRegFullName('');
    setRegUsername('');
    setRegEmail('');
    setRegCountryCode('+91');
    setRegPhone('');
    setRegPassword('');
    setRegConfirmPassword('');
    setUsernameStatus('idle');
  };

  // Real-time username uniqueness check debounced
  useEffect(() => {
    if (mode !== 'signup') return;
    const cleanUser = regUsername.trim().toLowerCase();
    if (!cleanUser || cleanUser.length < 3) {
      setUsernameStatus('idle');
      return;
    }

    setUsernameStatus('checking');
    const timer = setTimeout(async () => {
      try {
        const res = await apiClient.get(`/auth/check-username?username=${encodeURIComponent(cleanUser)}`);
        if (res.data?.available) {
          setUsernameStatus('available');
        } else {
          setUsernameStatus('taken');
        }
      } catch (err) {
        setUsernameStatus('idle');
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [regUsername, mode]);

  // If already authenticated, redirect to appropriate dashboard based on actual role
  useEffect(() => {
    if (auth.isAuthenticated) {
      const roles = auth.user?.profile.roles || auth.user?.profile.realm_access?.roles || [];
      if (roles.includes('ROLE_OWNER')) {
        navigate('/owner/dashboard');
      } else {
        navigate('/renter/dashboard');
      }
    }
  }, [auth.isAuthenticated, auth.user, navigate]);

  // Clear sign-up form fields whenever entering sign-up mode so saved credentials don't occupy fields
  useEffect(() => {
    if (mode === 'signup') {
      clearSignUpFields();
    }
  }, [mode]);

  // Synchronize URL search params
  const handleSwitchMode = (newMode: 'signin' | 'signup') => {
    setMode(newMode);
    setErrorMessage(null);
    setSuccessMessage(null);
    if (newMode === 'signup') {
      clearSignUpFields();
    }
    setSearchParams({ portal, mode: newMode });
  };

  // Handle selecting account type during registration
  const handleSelectPortal = (selected: 'renter' | 'owner') => {
    setPortal(selected);
    setErrorMessage(null);
    setSuccessMessage(null);
    setSearchParams({ portal: selected, mode });
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setErrorMessage('Please provide both username and password.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    const result = await auth.login(username, password);
    setIsSubmitting(false);

    if (result.success) {
      const userRoles = result.user?.profile.roles || result.user?.profile.realm_access?.roles || [];
      const isHost = result.role === 'owner' || userRoles.includes('ROLE_OWNER');
      if (isHost) {
        navigate('/owner/dashboard');
      } else {
        navigate('/renter/dashboard');
      }
    } else {
      const rawError = result.error || '';
      const lower = rawError.toLowerCase();
      if (
        !rawError ||
        lower.includes('failed') ||
        lower.includes('invalid') ||
        lower.includes('attempt') ||
        lower.includes('credential') ||
        lower.includes('unauthorized') ||
        lower.includes('bad request')
      ) {
        setErrorMessage('Username or password is wrong. Please check your credentials and try again.');
      } else {
        setErrorMessage(rawError);
      }
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!regUsername.trim() || !regEmail.trim()) {
      setErrorMessage('Please fill in all required fields (username, email, phone number, password).');
      return;
    }

    if (usernameStatus === 'taken') {
      setErrorMessage(`The username '${regUsername}' is already taken. Please choose another username.`);
      return;
    }

    if (!regEmail.includes('@') || !regEmail.includes('.')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    // MANDATORY Phone Number validation
    if (!regPhone.trim()) {
      setErrorMessage('Phone number is mandatory. Please provide your contact number.');
      return;
    }

    const cleanedPhoneDigits = regPhone.trim().replace(/[\s-]/g, '');
    if (!/^\d{6,15}$/.test(cleanedPhoneDigits)) {
      setErrorMessage('Please enter a valid phone number (digits only, 6 to 15 digits).');
      return;
    }

    // Password requirements: min 8 chars, 1 uppercase, 1 lowercase, 1 symbol
    if (!passwordValidation.hasMinLength) {
      setErrorMessage('Password must be at least 8 characters long.');
      return;
    }

    if (!passwordValidation.hasUpper) {
      setErrorMessage('Password must contain at least one uppercase letter (A-Z).');
      return;
    }

    if (!passwordValidation.hasLower) {
      setErrorMessage('Password must contain at least one lowercase letter (a-z).');
      return;
    }

    if (!passwordValidation.hasSymbol) {
      setErrorMessage('Password must contain at least one symbol or special character (e.g. !@#$%^&*).');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setErrorMessage('Passwords do not match. Please re-enter.');
      return;
    }

    if (!agreeTerms) {
      setErrorMessage('Please agree to the Terms of Service to continue.');
      return;
    }

    setIsSubmitting(true);
    const fullPhoneNumber = `${regCountryCode} ${regPhone.trim()}`;

    try {
      const result = await auth.register({
        username: regUsername.trim(),
        email: regEmail.trim(),
        password: regPassword.trim(),
        fullName: regFullName.trim() || regUsername.trim(),
        portal,
        phoneNumber: fullPhoneNumber
      });

      if (result.success) {
        if (result.user) {
          setSuccessMessage('Account created successfully! Redirecting to your dashboard...');
          setTimeout(() => {
            if (portal === 'owner') {
              navigate('/owner/dashboard');
            } else {
              navigate('/renter/dashboard');
            }
          }, 1200);
        } else {
          setSuccessMessage('Account created successfully! Please sign in with your credentials.');
          setUsername(regUsername.trim());
          setPassword('');
          setMode('signin');
        }
      } else {
        setErrorMessage(result.error || 'Failed to create account. Please check your details and try again.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'An error occurred during account creation.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isOwner = portal === 'owner';
  const isSignUp = mode === 'signup';

  return (
    <div className="min-h-screen bg-slate-50/70 flex flex-col justify-between selection:bg-blue-500 selection:text-white">
      {/* Top Navbar */}
      <header className="bg-white/90 backdrop-blur-md border-b border-gray-200/80 px-4 sm:px-8 py-3.5 shadow-2xs sticky top-0 z-30">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 group">
            <motion.div 
              whileHover={{ rotate: [0, -5, 5, 0] }}
              transition={{ duration: 0.4 }}
              className={`p-2 rounded-xl text-white shadow-xs transition-colors ${isOwner ? 'bg-emerald-600' : 'bg-blue-600'}`}
            >
              {isOwner ? <Building className="h-5 w-5" /> : <Car className="h-5 w-5" />}
            </motion.div>
            <span className="text-xl font-black text-gray-900 tracking-tight group-hover:text-blue-600 transition-colors">ParkLend</span>
          </Link>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold text-gray-600">
              <button
                type="button"
                onClick={() => handleSwitchMode('signin')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${!isSignUp ? 'bg-white text-gray-900 shadow-xs font-bold' : 'hover:text-gray-900'}`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode('signup')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${isSignUp ? 'bg-white text-gray-900 shadow-xs font-bold' : 'hover:text-gray-900'}`}
              >
                Sign Up
              </button>
            </div>

            <Link 
              to="/" 
              className="text-xs sm:text-sm font-semibold text-gray-500 hover:text-gray-900 transition-colors"
            >
              &larr; Back to Home
            </Link>
          </div>
        </div>
      </header>

      {/* Main Dual-Sided Auth Container with Motion entrance */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-10">
        <motion.div 
          initial={{ opacity: 0, y: 18, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-5xl bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-200/90 overflow-hidden flex flex-col lg:flex-row"
        >
          
          {/* Left Branded Showcase Panel */}
          <div className={`w-full lg:w-5/12 p-8 sm:p-12 text-white flex flex-col justify-between transition-colors duration-500 relative overflow-hidden ${
            isOwner 
              ? 'bg-gradient-to-br from-slate-950 via-emerald-950 to-teal-950' 
              : 'bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950'
          }`}>
            <div className="absolute top-0 right-0 w-80 h-80 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />

            {/* Top Showcase Content with crossfade AnimatePresence */}
            <AnimatePresence mode="wait">
              <motion.div 
                key={`${portal}-${mode}`}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.3 }}
                className="relative z-10 space-y-6"
              >
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-white/10 border border-white/20 backdrop-blur-sm">
                  <Sparkles size={14} className={isOwner ? 'text-emerald-400' : 'text-blue-400'} />
                  <span>{isOwner ? 'Host & Space Owner Portal' : 'Driver & Renter Portal'}</span>
                </div>

                <div>
                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight leading-snug">
                    {isSignUp 
                      ? (isOwner ? 'Join ParkLend and start earning from your spots.' : 'Create an account to book parking anywhere in seconds.')
                      : (isOwner ? 'Monetize your unused parking space.' : 'Find and reserve parking spots instantly.')}
                  </h2>
                  <p className="text-sm text-gray-300 mt-2.5 leading-relaxed">
                    {isOwner 
                      ? 'Join hundreds of property owners earning consistent passive income with 24/7 automated booking clearance and guaranteed payouts.'
                      : 'Skip the circling. Reserve private driveways, garages, and commercial spots with live directions and secure in-app payments.'}
                  </p>
                </div>

                {/* Feature Highlights */}
                <div className="space-y-3.5 pt-2">
                  {isOwner ? (
                    <>
                      <div className="flex items-center gap-3 text-sm font-semibold text-emerald-100">
                        <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 shrink-0">
                          <DollarSign size={16} />
                        </div>
                        <span>Keep 80% of all gross reservation earnings</span>
                      </div>
                      <div className="flex items-center gap-3 text-sm font-semibold text-emerald-100">
                        <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 shrink-0">
                          <ShieldCheck size={16} />
                        </div>
                        <span>Automated 24/7 double-booking lock protection</span>
                      </div>
                      <div className="flex items-center gap-3 text-sm font-semibold text-emerald-100">
                        <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 shrink-0">
                          <TrendingUp size={16} />
                        </div>
                        <span>Instant payout withdrawals & CSV financial export</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-3 text-sm font-semibold text-blue-100">
                        <div className="p-1.5 rounded-lg bg-blue-500/20 text-blue-400 shrink-0">
                          <MapPin size={16} />
                        </div>
                        <span>Geospatial AI nearby spot recommendations</span>
                      </div>
                      <div className="flex items-center gap-3 text-sm font-semibold text-blue-100">
                        <div className="p-1.5 rounded-lg bg-blue-500/20 text-blue-400 shrink-0">
                          <Clock size={16} />
                        </div>
                        <span>Live countdown clocks & parking deadline alerts</span>
                      </div>
                      <div className="flex items-center gap-3 text-sm font-semibold text-blue-100">
                        <div className="p-1.5 rounded-lg bg-blue-500/20 text-blue-400 shrink-0">
                          <CheckCircle2 size={16} />
                        </div>
                        <span>Verified spaces with EV charging & CCTV tags</span>
                      </div>
                    </>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Bottom Testimonial Snippet */}
            <div className="relative z-10 pt-8 mt-8 border-t border-white/10">
              <div className="bg-white/5 backdrop-blur-xs p-4 rounded-2xl border border-white/10">
                <p className="text-xs text-gray-200 italic">
                  {isOwner 
                    ? '"ParkLend made it so easy to list our unused commercial driveway spaces. We withdrew over $1,200 last month seamlessly."'
                    : '"Never stress about event parking again. Booked a spot 2 minutes from the arena and walked right in."'}
                </p>
                <p className="text-[11px] font-bold text-gray-400 mt-2">
                  {isOwner ? '— Michael R., Verified Property Host' : '— Sarah K., Daily Commuter'}
                </p>
              </div>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="w-full lg:w-7/12 p-6 sm:p-10 lg:p-12 flex flex-col justify-between bg-white">
            <div>
              {/* Top Mode Tabs: Sign In vs Create Account */}
              <div className="flex border-b border-gray-200 mb-6">
                <button
                  type="button"
                  onClick={() => handleSwitchMode('signin')}
                  className={`flex-1 pb-3 text-sm font-bold text-center flex items-center justify-center gap-2 relative cursor-pointer transition-colors ${
                    !isSignUp 
                      ? (isOwner ? 'text-emerald-700' : 'text-blue-700') 
                      : 'text-gray-400 hover:text-gray-700'
                  }`}
                >
                  <LogIn size={16} />
                  <span>Sign In</span>
                  {!isSignUp && (
                    <motion.div
                      layoutId="auth-mode-indicator"
                      transition={{ type: "spring", bounce: 0.2, duration: 0.35 }}
                      className={`absolute bottom-0 left-0 right-0 h-0.5 ${isOwner ? 'bg-emerald-600' : 'bg-blue-600'}`}
                    />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleSwitchMode('signup')}
                  className={`flex-1 pb-3 text-sm font-bold text-center flex items-center justify-center gap-2 relative cursor-pointer transition-colors ${
                    isSignUp 
                      ? (isOwner ? 'text-emerald-700' : 'text-blue-700') 
                      : 'text-gray-400 hover:text-gray-700'
                  }`}
                >
                  <UserPlus size={16} />
                  <span>Create Account</span>
                  {isSignUp && (
                    <motion.div
                      layoutId="auth-mode-indicator"
                      transition={{ type: "spring", bounce: 0.2, duration: 0.35 }}
                      className={`absolute bottom-0 left-0 right-0 h-0.5 ${isOwner ? 'bg-emerald-600' : 'bg-blue-600'}`}
                    />
                  )}
                </button>
              </div>

              {/* Account Type Selection ONLY on Sign Up mode */}
              {isSignUp && (
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">I Want To Register As</p>
                    <Badge variant={isOwner ? "emerald" : "blue"}>
                      {isOwner ? "Host Role" : "Driver Role"}
                    </Badge>
                  </div>
                  <div className="bg-slate-100/80 p-1.5 rounded-2xl flex items-center gap-1.5 border border-slate-200/80 relative">
                    <button
                      type="button"
                      onClick={() => handleSelectPortal('renter')}
                      className={`relative z-10 flex-1 py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        !isOwner ? 'text-blue-700' : 'text-gray-500 hover:text-gray-800'
                      }`}
                    >
                      {!isOwner && (
                        <motion.div
                          layoutId="auth-portal-pill"
                          transition={{ type: "spring", bounce: 0.22, duration: 0.38 }}
                          className="absolute inset-0 bg-white rounded-xl shadow-xs border border-gray-200/80 z-[-1]"
                        />
                      )}
                      <Car size={18} className={!isOwner ? 'text-blue-600' : 'text-gray-400'} />
                      <span>Driver / Renter</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectPortal('owner')}
                      className={`relative z-10 flex-1 py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        isOwner ? 'text-emerald-700' : 'text-gray-500 hover:text-gray-800'
                      }`}
                    >
                      {isOwner && (
                        <motion.div
                          layoutId="auth-portal-pill"
                          transition={{ type: "spring", bounce: 0.22, duration: 0.38 }}
                          className="absolute inset-0 bg-white rounded-xl shadow-xs border border-gray-200/80 z-[-1]"
                        />
                      )}
                      <Building size={18} className={isOwner ? 'text-emerald-600' : 'text-gray-400'} />
                      <span>Host / Owner</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Title & Description */}
              <div className="mb-5">
                <h1 className="text-2xl font-black text-gray-900 tracking-tight">
                  {isSignUp 
                    ? (isOwner ? 'Create Your Host Account' : 'Create Your Driver Account')
                    : 'Sign In to Your Account'}
                </h1>
                <p className="text-xs sm:text-sm text-gray-500 mt-1">
                  {isSignUp 
                    ? `Fill in the details below to register as a verified ${isOwner ? 'host' : 'driver'} on ParkLend.`
                    : 'Authenticate securely using your credentials to access your dashboard.'}
                </p>
              </div>

              {/* Success Banner */}
              {successMessage && (
                <motion.div 
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2"
                >
                  <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                  <span>{successMessage}</span>
                </motion.div>
              )}

              {/* Error Banner */}
              {errorMessage && (
                <motion.div 
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2"
                >
                  <AlertCircle size={16} className="text-rose-600 shrink-0" />
                  <span>{errorMessage}</span>
                </motion.div>
              )}

              {/* Forms Container */}
              <AnimatePresence mode="wait">
                {!isSignUp ? (
                  /* ================= SIGN IN FORM ================= */
                  <motion.form 
                    key="signin-form"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    onSubmit={handleSignIn} 
                    className="space-y-4"
                  >
                    {/* Username Input */}
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                        Username or Email
                      </label>
                      <div className="relative">
                        <User size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                        <input
                          type="text"
                          required
                          name="username"
                          autoComplete="username"
                          value={username}
                          onChange={e => setUsername(e.target.value)}
                          placeholder={isOwner ? "owner or host email" : "renter or driver email"}
                          className={`w-full pl-10 pr-4 py-3 bg-gray-50/70 border border-gray-200 rounded-xl text-sm font-medium focus:bg-white focus:outline-none transition-all shadow-2xs ${
                            isOwner ? 'focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500' : 'focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
                          }`}
                        />
                      </div>
                    </div>

                    {/* Password Input */}
                    <div>
                      <div className="flex justify-between items-center mb-1.5">
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                          Password
                        </label>
                      </div>
                      <div className="relative">
                        <Lock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                        <input
                          type={showPassword ? "text" : "password"}
                          required
                          name="password"
                          autoComplete="current-password"
                          value={password}
                          onChange={e => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className={`w-full pl-10 pr-11 py-3 bg-gray-50/70 border border-gray-200 rounded-xl text-sm font-medium focus:bg-white focus:outline-none transition-all shadow-2xs ${
                            isOwner ? 'focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500' : 'focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
                        >
                          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>

                    {/* Remember Me Checkbox */}
                    <div className="flex items-center justify-between text-xs pt-1">
                      <label className="flex items-center gap-2 cursor-pointer text-gray-600 font-medium">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={e => setRememberMe(e.target.checked)}
                          className={`rounded text-blue-600 focus:ring-0 ${isOwner ? 'accent-emerald-600' : 'accent-blue-600'}`}
                        />
                        <span>Remember this session</span>
                      </label>
                      <span className="text-gray-400 font-mono text-[11px]">JWT Protected</span>
                    </div>

                    {/* Submit Button */}
                    <div className="pt-2">
                      <Button
                        type="submit"
                        variant={isOwner ? "emerald" : "primary"}
                        size="lg"
                        isLoading={isSubmitting}
                        className="w-full shadow-md font-bold text-sm h-12"
                      >
                        <span>Sign In</span>
                        <ArrowRight size={16} />
                      </Button>
                    </div>
                  </motion.form>
                ) : (
                  /* ================= SIGN UP FORM ================= */
                  <motion.form 
                    key="signup-form"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    onSubmit={handleSignUp} 
                    autoComplete="off"
                    className="space-y-3.5"
                  >
                    {/* Hidden decoy fields to prevent browser autofill from dumping saved credentials */}
                    <input type="text" name="fakeusernameremembered" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />
                    <input type="password" name="fakepasswordremembered" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />

                    {/* Full Name & Username in 2 columns */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                          Full Name
                        </label>
                        <div className="relative">
                          <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                          <input
                            type="text"
                            required
                            name="new-account-fullname"
                            autoComplete="off"
                            value={regFullName}
                            onChange={e => setRegFullName(e.target.value)}
                            placeholder="Alex Morgan"
                            className={`w-full pl-9 pr-3 py-2.5 bg-gray-50/70 border border-gray-200 rounded-xl text-xs sm:text-sm font-medium focus:bg-white focus:outline-none transition-all shadow-2xs ${
                              isOwner ? 'focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500' : 'focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
                            }`}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                            Username <span className="text-rose-500 font-bold">*</span>
                          </label>
                          {usernameStatus === 'checking' && (
                            <span className="text-[10px] text-gray-400 font-medium flex items-center gap-1">
                              <span className="w-2 h-2 border border-gray-400 border-t-transparent rounded-full animate-spin" />
                              Checking...
                            </span>
                          )}
                          {usernameStatus === 'available' && (
                            <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-0.5">
                              <Check size={11} className="text-emerald-600" /> Available
                            </span>
                          )}
                          {usernameStatus === 'taken' && (
                            <span className="text-[10px] text-rose-600 font-bold flex items-center gap-0.5">
                              <XIcon size={11} className="text-rose-600" /> Already taken
                            </span>
                          )}
                        </div>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xs pointer-events-none">@</span>
                          <input
                            type="text"
                            required
                            name="new-account-username"
                            autoComplete="off"
                            value={regUsername}
                            onChange={e => setRegUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_.-]/g, ''))}
                            placeholder="alex_m"
                            className={`w-full pl-8 pr-3 py-2.5 bg-gray-50/70 border rounded-xl text-xs sm:text-sm font-medium focus:bg-white focus:outline-none transition-all shadow-2xs ${
                              usernameStatus === 'taken'
                                ? 'border-rose-400 focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500'
                                : usernameStatus === 'available'
                                ? 'border-emerald-400 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500'
                                : 'border-gray-200 ' + (isOwner ? 'focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500' : 'focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500')
                            }`}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Email Address - Clean Full Width */}
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                        Email Address <span className="text-rose-500 font-bold">*</span>
                      </label>
                      <div className="relative">
                        <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                        <input
                          type="email"
                          required
                          name="new-account-email"
                          autoComplete="off"
                          value={regEmail}
                          onChange={e => setRegEmail(e.target.value)}
                          placeholder="alex@example.com"
                          className={`w-full pl-9 pr-3 py-2.5 bg-gray-50/70 border border-gray-200 rounded-xl text-xs sm:text-sm font-medium focus:bg-white focus:outline-none transition-all shadow-2xs ${
                            isOwner ? 'focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500' : 'focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
                          }`}
                        />
                      </div>
                    </div>

                    {/* Phone Number - Clean Full Width with Compact Country Code and Generous Space for Mobile Number */}
                    <div>
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                        Phone Number <span className="text-rose-500 font-bold">*</span>
                      </label>
                      <div className="flex gap-2">
                        {/* Compact Country Code Dropdown without wasted space */}
                        <div className="w-[80px] sm:w-[86px] shrink-0">
                          <select
                            value={regCountryCode}
                            onChange={e => setRegCountryCode(e.target.value)}
                            className="w-full h-[41px] px-2 py-2 text-xs font-bold border border-gray-200 rounded-xl bg-gray-50/70 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer text-gray-800 shadow-2xs transition-all tracking-tight"
                          >
                            {COUNTRY_CODES.map(c => (
                              <option key={c.code} value={c.code}>
                                {c.flag} {c.code}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Spacious Mobile Number Input */}
                        <div className="flex-1 relative">
                          <Phone size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                          <input
                            type="tel"
                            required
                            name="new-account-phone"
                            autoComplete="off"
                            value={regPhone}
                            onChange={e => setRegPhone(e.target.value)}
                            placeholder="Enter mobile number..."
                            className={`w-full pl-9 pr-3 py-2.5 bg-gray-50/70 border border-gray-200 rounded-xl text-xs sm:text-sm font-medium focus:bg-white focus:outline-none transition-all shadow-2xs ${
                              isOwner ? 'focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500' : 'focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
                            }`}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Password & Confirm Password */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                          Password <span className="text-rose-500 font-bold">*</span>
                        </label>
                        <div className="relative">
                          <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                          <input
                            type={showRegPassword ? "text" : "password"}
                            required
                            name="new-account-password"
                            autoComplete="new-password"
                            value={regPassword}
                            onChange={e => setRegPassword(e.target.value)}
                            placeholder="Min 8 chars, 1 uppercase, 1 symbol"
                            className={`w-full pl-9 pr-9 py-2.5 bg-gray-50/70 border border-gray-200 rounded-xl text-xs sm:text-sm font-medium focus:bg-white focus:outline-none transition-all shadow-2xs ${
                              isOwner ? 'focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500' : 'focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowRegPassword(!showRegPassword)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
                          >
                            {showRegPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
                          Confirm Password <span className="text-rose-500 font-bold">*</span>
                        </label>
                        <div className="relative">
                          <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                          <input
                            type={showRegConfirmPassword ? "text" : "password"}
                            required
                            name="new-account-confirm-password"
                            autoComplete="new-password"
                            value={regConfirmPassword}
                            onChange={e => setRegConfirmPassword(e.target.value)}
                            placeholder="Repeat password"
                            className={`w-full pl-9 pr-9 py-2.5 bg-gray-50/70 border border-gray-200 rounded-xl text-xs sm:text-sm font-medium focus:bg-white focus:outline-none transition-all shadow-2xs ${
                              regConfirmPassword && regConfirmPassword !== regPassword 
                                ? 'border-rose-300 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20' 
                                : isOwner ? 'focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500' : 'focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowRegConfirmPassword(!showRegConfirmPassword)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
                          >
                            {showRegConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Real-time Password Requirements Checklist */}
                    <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-2.5 space-y-1.5 text-[11px]">
                      <p className="font-bold text-gray-600 uppercase tracking-wider text-[10px]">
                        Password requirements:
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        <div className={`flex items-center gap-1.5 font-medium transition-colors ${passwordValidation.hasMinLength ? 'text-emerald-700 font-bold' : 'text-gray-400'}`}>
                          <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] font-bold ${passwordValidation.hasMinLength ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-200 text-gray-400'}`}>
                            ✓
                          </span>
                          <span>At least 8 characters</span>
                        </div>
                        <div className={`flex items-center gap-1.5 font-medium transition-colors ${passwordValidation.hasUpper ? 'text-emerald-700 font-bold' : 'text-gray-400'}`}>
                          <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] font-bold ${passwordValidation.hasUpper ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-200 text-gray-400'}`}>
                            ✓
                          </span>
                          <span>1 Uppercase (A-Z)</span>
                        </div>
                        <div className={`flex items-center gap-1.5 font-medium transition-colors ${passwordValidation.hasLower ? 'text-emerald-700 font-bold' : 'text-gray-400'}`}>
                          <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] font-bold ${passwordValidation.hasLower ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-200 text-gray-400'}`}>
                            ✓
                          </span>
                          <span>1 Lowercase (a-z)</span>
                        </div>
                        <div className={`flex items-center gap-1.5 font-medium transition-colors ${passwordValidation.hasSymbol ? 'text-emerald-700 font-bold' : 'text-gray-400'}`}>
                          <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] font-bold ${passwordValidation.hasSymbol ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-200 text-gray-400'}`}>
                            ✓
                          </span>
                          <span>1 Symbol (!@#$...)</span>
                        </div>
                      </div>
                    </div>

                    {/* Agree Terms Checkbox */}
                    <div className="pt-1">
                      <label className="flex items-start gap-2 cursor-pointer text-xs text-gray-600">
                        <input
                          type="checkbox"
                          checked={agreeTerms}
                          onChange={e => setAgreeTerms(e.target.checked)}
                          className={`mt-0.5 rounded text-blue-600 focus:ring-0 ${isOwner ? 'accent-emerald-600' : 'accent-blue-600'}`}
                        />
                        <span>
                          I agree to ParkLend's{' '}
                          <a href="#terms" className="text-gray-900 underline font-semibold">Terms of Service</a>{' '}
                          and{' '}
                          <a href="#privacy" className="text-gray-900 underline font-semibold">Privacy Policy</a>.
                        </span>
                      </label>
                    </div>

                    {/* Submit Button */}
                    <div className="pt-2">
                      <Button
                        type="submit"
                        variant={isOwner ? "emerald" : "primary"}
                        size="lg"
                        isLoading={isSubmitting}
                        className="w-full shadow-md font-bold text-sm h-12"
                      >
                        <UserCheck size={18} />
                        <span>{isOwner ? 'Create Host Account' : 'Create Driver Account'}</span>
                        <ArrowRight size={16} />
                      </Button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>

            {/* Bottom Toggle Prompt between Sign In & Sign Up */}
            <div className="pt-5 mt-5 border-t border-gray-100 flex items-center justify-center text-xs text-gray-500">
              <div>
                {!isSignUp ? (
                  <span>
                    Don't have an account yet?{' '}
                    <button
                      type="button"
                      onClick={() => handleSwitchMode('signup')}
                      className={`font-bold underline hover:opacity-80 cursor-pointer ${isOwner ? 'text-emerald-700' : 'text-blue-700'}`}
                    >
                      Sign Up here &rarr;
                    </button>
                  </span>
                ) : (
                  <span>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => handleSwitchMode('signin')}
                      className={`font-bold underline hover:opacity-80 cursor-pointer ${isOwner ? 'text-emerald-700' : 'text-blue-700'}`}
                    >
                      Sign In &rarr;
                    </button>
                  </span>
                )}
              </div>
            </div>
          </div>

        </motion.div>
      </main>

      {/* Footer */}
      <footer className="text-center py-4 text-xs text-gray-400 border-t border-gray-200/60 bg-white">
        ParkLend Secure JWT Authentication &bull; OpenID Connect Resource Server
      </footer>
    </div>
  );
};
