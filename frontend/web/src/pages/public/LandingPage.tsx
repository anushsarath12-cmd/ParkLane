import React from 'react';
import { useAuth } from '../../providers/AuthProvider';
import { 
  MapPin, 
  ShieldCheck, 
  CreditCard, 
  ArrowRight, 
  Sparkles, 
  Car, 
  Building, 
  CheckCircle2, 
  Clock, 
  Star 
} from 'lucide-react';
import { Navigate, Link } from 'react-router-dom';
import { motion, type Variants } from 'motion/react';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/card';

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.1,
    },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: "easeOut" },
  },
};

export const LandingPage: React.FC = () => {
  const auth = useAuth();

  // If already logged in, skip the landing page and go straight to the app
  if (auth.isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-slate-50/60 flex flex-col selection:bg-blue-600 selection:text-white overflow-x-hidden">
      {/* Navbar with glassmorphism */}
      <nav className="bg-white/85 backdrop-blur-md sticky top-0 z-40 border-b border-gray-200/80 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 group">
            <motion.div 
              whileHover={{ rotate: [0, -6, 6, 0] }}
              transition={{ duration: 0.4 }}
              className="bg-blue-600 p-2.5 rounded-xl text-white shadow-sm shadow-blue-500/20"
            >
              <MapPin className="h-5 w-5 sm:h-6 sm:w-6" />
            </motion.div>
            <span className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight group-hover:text-blue-600 transition-colors">
              ParkLend
            </span>
          </Link>

          <div className="flex items-center gap-3 sm:gap-6">
            <a href="#features" className="hidden sm:inline-block text-sm font-semibold text-gray-600 hover:text-blue-600 transition-colors">
              Features
            </a>
            <a href="#metrics" className="hidden sm:inline-block text-sm font-semibold text-gray-600 hover:text-blue-600 transition-colors">
              Platform Stats
            </a>
            <Link to="/login">
              <Button variant="primary" size="sm" className="rounded-full px-5 shadow-sm font-bold">
                <span>Sign In / Register</span>
                <ArrowRight size={14} />
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section with Motion Stagger */}
      <section className="flex-1 flex items-center justify-center bg-gradient-to-b from-blue-50/70 via-white to-slate-50/80 px-4 sm:px-6 lg:px-8 py-16 sm:py-24 lg:py-32 relative overflow-hidden">
        {/* Subtle background ambient glows */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-blue-400/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/3 right-10 w-[300px] h-[250px] bg-indigo-400/10 rounded-full blur-3xl pointer-events-none" />

        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="max-w-4xl mx-auto text-center relative z-10"
        >
          <motion.div variants={itemVariants} className="inline-block mb-6">
            <Badge variant="blue" className="px-3.5 py-1 text-xs gap-1.5 shadow-2xs font-bold border-blue-200/80">
              <Sparkles size={13} className="text-blue-600" />
              <span>Smart Urban Parking & Host Monetization Platform</span>
            </Badge>
          </motion.div>

          <motion.h1 
            variants={itemVariants}
            className="text-3xl sm:text-5xl lg:text-6xl font-black text-gray-900 tracking-tight leading-[1.12] mb-5 sm:mb-6"
          >
            Find the perfect parking spot, <span className="text-blue-600">instantly.</span>
          </motion.h1>

          <motion.p 
            variants={itemVariants}
            className="text-base sm:text-lg lg:text-xl text-gray-600 mb-8 sm:mb-10 max-w-2xl mx-auto leading-relaxed"
          >
            ParkLend seamlessly connects drivers with verified private parking spots, driveways, and garages. Save time, eliminate circling, and park with complete peace of mind.
          </motion.p>

          <motion.div 
            variants={itemVariants}
            className="flex flex-col sm:flex-row justify-center items-center gap-3 sm:gap-4 max-w-md mx-auto sm:max-w-none"
          >
            <Link to="/login?portal=renter" className="w-full sm:w-auto">
              <Button variant="primary" size="lg" className="w-full sm:w-auto rounded-2xl shadow-lg shadow-blue-500/25">
                <Car size={18} />
                <span>Find Parking Near Me</span>
                <ArrowRight size={16} />
              </Button>
            </Link>

            <Link to="/login?portal=owner" className="w-full sm:w-auto">
              <Button variant="outline" size="lg" className="w-full sm:w-auto rounded-2xl border-gray-300 hover:bg-gray-100">
                <Building size={18} className="text-emerald-600" />
                <span>Become a Host</span>
              </Button>
            </Link>
          </motion.div>

          {/* Micro trust row */}
          <motion.div 
            variants={itemVariants}
            className="mt-10 sm:mt-12 flex flex-wrap items-center justify-center gap-6 text-xs text-gray-500 font-semibold"
          >
            <span className="flex items-center gap-1.5">
              <CheckCircle2 size={15} className="text-emerald-500" /> Guaranteed Reserved Spot
            </span>
            <span className="flex items-center gap-1.5">
              <Clock size={15} className="text-blue-500" /> Live Countdown & Status Alerts
            </span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck size={15} className="text-purple-500" /> Zero Double-Booking Lock
            </span>
          </motion.div>
        </motion.div>
      </section>

      {/* Metrics Banner */}
      <section id="metrics" className="bg-white border-y border-gray-200/90 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 text-center">
          <div className="p-3">
            <p className="text-2xl sm:text-4xl font-black text-gray-900 tracking-tight">12,000+</p>
            <p className="text-xs sm:text-sm text-gray-500 font-medium mt-1">Bookings Completed</p>
          </div>
          <div className="p-3">
            <p className="text-2xl sm:text-4xl font-black text-blue-600 tracking-tight">99.9%</p>
            <p className="text-xs sm:text-sm text-gray-500 font-medium mt-1">Double-Booking Free</p>
          </div>
          <div className="p-3">
            <p className="text-2xl sm:text-4xl font-black text-emerald-600 tracking-tight">80%</p>
            <p className="text-xs sm:text-sm text-gray-500 font-medium mt-1">Payout to Hosts</p>
          </div>
          <div className="p-3">
            <p className="text-2xl sm:text-4xl font-black text-amber-500 tracking-tight flex items-center justify-center gap-1">
              4.9 <Star size={20} className="fill-amber-400 text-amber-400" />
            </p>
            <p className="text-xs sm:text-sm text-gray-500 font-medium mt-1">Average Driver Rating</p>
          </div>
        </div>
      </section>

      {/* Features Section using Shadcn Cards & Motion Hover */}
      <section id="features" className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 bg-slate-50/50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12 sm:mb-16">
            <Badge variant="secondary" className="mb-3 px-3 py-1 text-xs uppercase tracking-wider font-bold">
              Core Capabilities
            </Badge>
            <h2 className="text-2xl sm:text-4xl font-black text-gray-900 tracking-tight">
              Engineered for seamless urban mobility
            </h2>
            <p className="text-gray-500 mt-2 text-sm sm:text-base max-w-xl mx-auto">
              Everything you need to park faster, earn reliably, and navigate effortlessly.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {/* Feature 1 */}
            <Card hoverEffect={true} className="bg-white border-gray-200/90 shadow-xs flex flex-col justify-between">
              <CardHeader>
                <div className="bg-blue-50 text-blue-600 w-12 h-12 rounded-xl flex items-center justify-center mb-4 border border-blue-100">
                  <MapPin className="h-6 w-6" />
                </div>
                <CardTitle className="text-lg font-bold">Geospatial Search & AI Routing</CardTitle>
                <CardDescription className="text-sm text-gray-600 mt-2 leading-relaxed">
                  Our spatial index finds available parking spots with live turn-by-turn routing, distance calculation, and arrival estimates.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-2">
                <span className="text-xs font-bold text-blue-600 flex items-center gap-1 group cursor-pointer">
                  Learn about search <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                </span>
              </CardContent>
            </Card>

            {/* Feature 2 */}
            <Card hoverEffect={true} className="bg-white border-gray-200/90 shadow-xs flex flex-col justify-between">
              <CardHeader>
                <div className="bg-emerald-50 text-emerald-600 w-12 h-12 rounded-xl flex items-center justify-center mb-4 border border-emerald-100">
                  <CreditCard className="h-6 w-6" />
                </div>
                <CardTitle className="text-lg font-bold">Secure Stripe & Automated Payouts</CardTitle>
                <CardDescription className="text-sm text-gray-600 mt-2 leading-relaxed">
                  Reserve spots with instant payment holds. Property hosts receive automated earnings, withdrawals, and financial CSV exports.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-2">
                <span className="text-xs font-bold text-emerald-600 flex items-center gap-1 group cursor-pointer">
                  Learn about payouts <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                </span>
              </CardContent>
            </Card>

            {/* Feature 3 */}
            <Card hoverEffect={true} className="bg-white border-gray-200/90 shadow-xs flex flex-col justify-between">
              <CardHeader>
                <div className="bg-purple-50 text-purple-600 w-12 h-12 rounded-xl flex items-center justify-center mb-4 border border-purple-100">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <CardTitle className="text-lg font-bold">Guaranteed Locking Engine</CardTitle>
                <CardDescription className="text-sm text-gray-600 mt-2 leading-relaxed">
                  Every reservation is backed by Redis distributed locks and transactional integrity, preventing double bookings under high load.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-2">
                <span className="text-xs font-bold text-purple-600 flex items-center gap-1 group cursor-pointer">
                  Learn about security <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                </span>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Dual Portal Showcase CTA Banner */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-white border-t border-gray-200/80">
        <div className="max-w-5xl mx-auto rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 p-8 sm:p-12 text-white relative overflow-hidden shadow-xl">
          <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="relative z-10 max-w-2xl">
            <Badge variant="blue" className="mb-4 bg-blue-500/20 text-blue-300 border-blue-400/30">
              Ready to get started?
            </Badge>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight mb-4">
              Join ParkLend as a driver or start monetizing as a host today.
            </h2>
            <p className="text-sm sm:text-base text-gray-300 mb-8 leading-relaxed">
              Sign up in seconds, get full access to verified spots, real-time live navigation, and automated booking clearance.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/login?portal=renter">
                <Button variant="primary" size="lg" className="rounded-xl shadow-lg shadow-blue-500/25">
                  <Car size={18} /> Driver Sign In
                </Button>
              </Link>
              <Link to="/login?portal=owner">
                <Button variant="emerald" size="lg" className="rounded-xl shadow-lg shadow-emerald-500/25">
                  <Building size={18} /> Host Sign In
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
      
      {/* Footer */}
      <footer className="bg-gray-950 text-gray-400 py-10 text-center text-xs sm:text-sm border-t border-gray-900">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 font-black text-white text-base">
            <MapPin className="text-blue-500 h-5 w-5" /> ParkLend
          </div>
          <p>&copy; {new Date().getFullYear()} ParkLend Inc. Enterprise Urban Parking Platform & OpenID Connect Resource Server.</p>
          <div className="flex gap-4 text-xs text-gray-400">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <Link to="/login" className="hover:text-white transition-colors">Portals</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

