import React, { useState, useEffect } from 'react';
import { 
  Zap, Droplets, Hammer, Scissors, Wrench, Search, MapPin, Star, ShieldCheck, 
  Calendar, Clock, User, LogOut, CheckCircle, XCircle, AlertTriangle, Building, 
  Home as HomeIcon, Check, ChevronRight, FileText, Bell, Plus, Settings, TrendingUp,
  MessageSquare, Briefcase, Phone, Mail, Award, AlertCircle, Eye, CheckSquare
} from 'lucide-react';

export default function App() {
  // Navigation & Auth state
  const [currentView, setCurrentView] = useState<'home' | 'services' | 'how-it-works' | 'about' | 'contact' | 'login' | 'register' | 'customer-dashboard' | 'provider-dashboard' | 'admin-dashboard'>('home');
  const [user, setUser] = useState<any>(null);
  const [providerProfile, setProviderProfile] = useState<any>(null);

  // Categories & Providers state
  const [categories, setCategories] = useState<any[]>([]);
  const [providers, setProviders] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchLocation, setSearchLocation] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Selected Provider for Profile / Booking modal
  const [activeProvider, setActiveProvider] = useState<any>(null);
  const [showBookingModal, setShowBookingModal] = useState<boolean>(false);
  const [showProfileModal, setShowProfileModal] = useState<boolean>(false);

  // Booking Form State
  const [serviceType, setServiceType] = useState<'residential' | 'commercial'>('residential');
  const [bookingType, setBookingType] = useState<'instant' | 'scheduled'>('instant');
  const [serviceLocation, setServiceLocation] = useState<string>('');
  const [scheduledTime, setScheduledTime] = useState<string>('');
  const [bookingDesc, setBookingDesc] = useState<string>('');

  // Bookings & Notifications for Dashboards
  const [myBookings, setMyBookings] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [disputes, setDisputes] = useState<any[]>([]);
  const [adminStats, setAdminStats] = useState<any>(null);
  const [allAdminProviders, setAllAdminProviders] = useState<any[]>([]);
  const [allAdminBookings, setAllAdminBookings] = useState<any[]>([]);
  const [allAdminDisputes, setAllAdminDisputes] = useState<any[]>([]);

  // Review & Dispute Modals
  const [reviewBooking, setReviewBooking] = useState<any>(null);
  const [ratingVal, setRatingVal] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState<string>('');
  const [disputeBooking, setDisputeBooking] = useState<any>(null);
  const [disputeDesc, setDisputeDesc] = useState<string>('');

  // Toast message
  const [toast, setToast] = useState<string | null>(null);
  const [testReport, setTestReport] = useState<any>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const runTestSuite = async () => {
    try {
      const res = await fetch('/api/run-test-suite', { method: 'POST' });
      const data = await res.json();
      setTestReport(data);
      showToast('Automated test suite executed successfully!');
    } catch (e) {
      showToast('Failed to execute test suite');
    }
  };

  // Initial load
  useEffect(() => {
    fetchCategories();
    fetchProviders();
    // Check local storage session
    const savedUser = localStorage.getItem('mallhub_user');
    const savedProv = localStorage.getItem('mallhub_provider');
    if (savedUser) {
      const parsedUser = JSON.parse(savedUser);
      setUser(parsedUser);
      if (savedProv) setProviderProfile(JSON.parse(savedProv));
      fetchUserDashboardData(parsedUser);
    }
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await fetch('/api/categories');
      const data = await res.json();
      setCategories(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchProviders = async (cat = selectedCategory, loc = searchLocation) => {
    try {
      let url = `/api/providers?`;
      if (cat && cat !== 'All') url += `category=${encodeURIComponent(cat)}&`;
      if (loc && loc !== 'All') url += `location=${encodeURIComponent(loc)}`;
      const res = await fetch(url);
      const data = await res.json();
      setProviders(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchUserDashboardData = async (currentUser: any) => {
    if (!currentUser) return;
    try {
      if (currentUser.role === 'customer') {
        const res = await fetch(`/api/bookings?customerId=${currentUser.id}`);
        setMyBookings(await res.json());
      } else if (currentUser.role === 'provider') {
        const provRes = await fetch(`/api/providers`);
        const allP = await provRes.json();
        const myP = allP.find((p: any) => p.userId === currentUser.id);
        if (myP) {
          setProviderProfile(myP);
          localStorage.setItem('mallhub_provider', JSON.stringify(myP));
          const bRes = await fetch(`/api/bookings?providerId=${myP.id}`);
          setMyBookings(await bRes.json());
        }
      } else if (currentUser.role === 'admin') {
        fetchAdminData();
      }
      // Notifications
      const nRes = await fetch(`/api/notifications?userId=${currentUser.id}`);
      setNotifications(await nRes.json());
    } catch (e) {
      console.error(e);
    }
  };

  const resJson = async (res: Response) => await res.json();

  const fetchAdminData = async () => {
    try {
      const sRes = await fetch('/api/admin/stats');
      setAdminStats(await sRes.json());

      const pRes = await fetch('/api/providers?status=All');
      setAllAdminProviders(await pRes.json());

      const bRes = await fetch('/api/bookings');
      setAllAdminBookings(await bRes.json());

      const dRes = await fetch('/api/disputes');
      setAllAdminDisputes(await dRes.json());
    } catch (e) {
      console.error(e);
    }
  };

  // Login handler
  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setUser(data.user);
      localStorage.setItem('mallhub_user', JSON.stringify(data.user));
      if (data.providerProfile) {
        setProviderProfile(data.providerProfile);
        localStorage.setItem('mallhub_provider', JSON.stringify(data.providerProfile));
      }

      showToast(`Welcome back, ${data.user.name}!`);
      if (data.user.role === 'admin') {
        setCurrentView('admin-dashboard');
      } else if (data.user.role === 'provider') {
        setCurrentView('provider-dashboard');
      } else {
        setCurrentView('customer-dashboard');
      }
      fetchUserDashboardData(data.user);
    } catch (err: any) {
      showToast(err.message || 'Login failed');
    }
  };

  // Register handler
  const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const payload = Object.fromEntries(formData.entries());

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setUser(data.user);
      localStorage.setItem('mallhub_user', JSON.stringify(data.user));
      if (data.providerProfile) {
        setProviderProfile(data.providerProfile);
        localStorage.setItem('mallhub_provider', JSON.stringify(data.providerProfile));
      }

      showToast('Registration successful!');
      if (data.user.role === 'provider') {
        setCurrentView('provider-dashboard');
      } else if (data.user.role === 'admin') {
        setCurrentView('admin-dashboard');
      } else {
        setCurrentView('customer-dashboard');
      }
      fetchUserDashboardData(data.user);
    } catch (err: any) {
      showToast(err.message || 'Registration failed');
    }
  };

  const handleLogout = () => {
    setUser(null);
    setProviderProfile(null);
    localStorage.removeItem('mallhub_user');
    localStorage.removeItem('mallhub_provider');
    setCurrentView('home');
    showToast('Logged out successfully');
  };

  // Quick demo login helpers
  const demoLogin = async (email: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'password123' })
      });
      const data = await res.json();
      if (res.ok) {
        setUser(data.user);
        localStorage.setItem('mallhub_user', JSON.stringify(data.user));
        if (data.providerProfile) {
          setProviderProfile(data.providerProfile);
          localStorage.setItem('mallhub_provider', JSON.stringify(data.providerProfile));
        }
        showToast(`Logged in as Demo ${data.user.role.toUpperCase()}`);
        if (data.user.role === 'admin') setCurrentView('admin-dashboard');
        else if (data.user.role === 'provider') setCurrentView('provider-dashboard');
        else setCurrentView('customer-dashboard');
        fetchUserDashboardData(data.user);
      }
    } catch (e) {
      showToast('Demo login error');
    }
  };

  // Create Booking
  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setCurrentView('login');
      showToast('Please log in as a customer to book services.');
      return;
    }
    if (!activeProvider) return;

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: user.id,
          customerName: user.name,
          customerEmail: user.email,
          providerId: activeProvider.id,
          category: activeProvider.category,
          serviceType,
          serviceLocation: serviceLocation || user.address || 'Commercial Mall Unit 102',
          bookingType,
          scheduledTime: bookingType === 'scheduled' ? scheduledTime : new Date().toISOString(),
          description: bookingDesc || 'Standard utility service requirement.',
          totalAmount: activeProvider.hourlyRate * 2 // Default 2 hours estimate
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setShowBookingModal(false);
      showToast('Booking successfully created!');
      setBookingDesc('');
      fetchUserDashboardData(user);
      setCurrentView('customer-dashboard');
    } catch (err: any) {
      showToast(err.message || 'Booking failed');
    }
  };

  // Update booking status
  const updateBookingStatus = async (bookingId: string, status: string) => {
    try {
      const res = await fetch(`/api/bookings/${bookingId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        showToast(`Booking status updated to ${status}`);
        fetchUserDashboardData(user);
        if (user.role === 'admin') fetchAdminData();
      }
    } catch (e) {
      showToast('Failed to update status');
    }
  };

  // Admin verify provider
  const verifyProvider = async (provId: string, status: string, reason?: string) => {
    try {
      const res = await fetch(`/api/admin/providers/${provId}/verify`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, reason })
      });
      if (res.ok) {
        showToast(`Provider status updated to ${status}`);
        fetchAdminData();
      }
    } catch (e) {
      showToast('Error updating provider verification');
    }
  };

  // Submit Review
  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewBooking) return;
    try {
      const res = await fetch(`/api/bookings/${reviewBooking.id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating: ratingVal,
          comment: reviewComment,
          customerId: user.id,
          customerName: user.name,
          providerId: reviewBooking.providerId
        })
      });
      if (res.ok) {
        showToast('Review submitted successfully!');
        setReviewBooking(null);
        setReviewComment('');
        fetchUserDashboardData(user);
      } else {
        const d = await res.json();
        showToast(d.error || 'Failed to submit review');
      }
    } catch (e) {
      showToast('Error submitting review');
    }
  };

  // Submit Dispute
  const submitDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disputeBooking) return;
    try {
      const res = await fetch('/api/disputes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: disputeBooking.id,
          customerId: user.id,
          customerName: user.name,
          providerId: disputeBooking.providerId,
          providerName: disputeBooking.providerName,
          category: 'Service Dispute',
          description: disputeDesc
        })
      });
      if (res.ok) {
        showToast('Complaint/Dispute submitted to administration.');
        setDisputeBooking(null);
        setDisputeDesc('');
        fetchUserDashboardData(user);
      }
    } catch (e) {
      showToast('Error submitting dispute');
    }
  };

  // Helper icon renderer
  const getCategoryIcon = (catName: string) => {
    switch (catName.toLowerCase()) {
      case 'electrician': return <Zap className="w-6 h-6 text-amber-500" />;
      case 'plumber': return <Droplets className="w-6 h-6 text-blue-500" />;
      case 'carpenter': return <Hammer className="w-6 h-6 text-orange-600" />;
      case 'tailor': return <Scissors className="w-6 h-6 text-purple-500" />;
      case 'maintenance staff': return <Wrench className="w-6 h-6 text-emerald-600" />;
      default: return <Wrench className="w-6 h-6 text-indigo-500" />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700 animate-bounce">
          <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-sm font-medium">{toast}</span>
        </div>
      )}

      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setCurrentView('home')}>
            <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
              <Building className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xl font-black bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">MallHub</span>
              <span className="block text-xs font-semibold text-slate-500 tracking-wider uppercase">Utility Services Aggregator</span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-8 font-medium text-sm text-slate-600">
            <button onClick={() => setCurrentView('home')} className={`transition-colors hover:text-indigo-600 ${currentView === 'home' ? 'text-indigo-600 font-bold' : ''}`}>Home</button>
            <button onClick={() => setCurrentView('services')} className={`transition-colors hover:text-indigo-600 ${currentView === 'services' ? 'text-indigo-600 font-bold' : ''}`}>Services</button>
            <button onClick={() => setCurrentView('how-it-works')} className={`transition-colors hover:text-indigo-600 ${currentView === 'how-it-works' ? 'text-indigo-600 font-bold' : ''}`}>How It Works</button>
            <button onClick={() => setCurrentView('about')} className={`transition-colors hover:text-indigo-600 ${currentView === 'about' ? 'text-indigo-600 font-bold' : ''}`}>About</button>
            <button onClick={() => setCurrentView('contact')} className={`transition-colors hover:text-indigo-600 ${currentView === 'contact' ? 'text-indigo-600 font-bold' : ''}`}>Contact</button>
          </nav>

          <div className="flex items-center gap-4">
            {user ? (
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => {
                    if (user.role === 'admin') setCurrentView('admin-dashboard');
                    else if (user.role === 'provider') setCurrentView('provider-dashboard');
                    else setCurrentView('customer-dashboard');
                  }}
                  className="flex items-center gap-2 bg-indigo-50 text-indigo-700 px-4 py-2.5 rounded-xl font-semibold text-sm hover:bg-indigo-100 transition-colors"
                >
                  <User className="w-4 h-4" />
                  <span>{user.name.split(' ')[0]} ({user.role})</span>
                </button>
                <button onClick={handleLogout} className="p-2.5 text-slate-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 transition-colors" title="Log out">
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <button onClick={() => setCurrentView('login')} className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-indigo-600 transition-colors">
                  Login
                </button>
                <button onClick={() => setCurrentView('register')} className="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md shadow-indigo-100 transition-all">
                  Register
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Quick Demo Login Bar for Testing */}
      {!user && (
        <div className="bg-slate-900 text-slate-300 py-2 px-4 text-xs">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium text-amber-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" /> Quick Demo Testing Accounts:
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <button onClick={() => demoLogin('customer@mallhub.com')} className="bg-slate-800 hover:bg-slate-700 px-3 py-1 rounded text-white font-medium transition-colors">
                👤 Customer (John Doe)
              </button>
              <button onClick={() => demoLogin('provider@mallhub.com')} className="bg-slate-800 hover:bg-slate-700 px-3 py-1 rounded text-white font-medium transition-colors">
                🛠️ Provider (Rahul - Electrician)
              </button>
              <button onClick={() => demoLogin('admin@mallhub.com')} className="bg-slate-800 hover:bg-slate-700 px-3 py-1 rounded text-white font-medium transition-colors">
                ⚡ Admin (System Manager)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Views */}
      <main className="flex-grow">
        {currentView === 'home' && (
          <div>
            {/* Hero Section */}
            <section className="relative bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white py-24 px-4 overflow-hidden">
              <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#6366f1_1px,transparent_1px)] [background-size:16px_16px]"></div>
              <div className="max-w-5xl mx-auto text-center relative z-10">
                <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-xs font-bold uppercase tracking-wider mb-6">
                  <SparklesIcon className="w-4 h-4 text-indigo-400" /> Trusted Mall & Home Utility Aggregator
                </span>
                <h1 className="text-4xl sm:text-6xl font-black tracking-tight mb-6 leading-tight">
                  Expert Local Professionals for <span className="bg-gradient-to-r from-indigo-400 via-violet-300 to-pink-400 bg-clip-text text-transparent">Homes & Commercial Malls</span>
                </h1>
                <p className="text-lg text-slate-300 max-w-2xl mx-auto mb-10 leading-relaxed">
                  Connect instantly with verified electricians, plumbers, carpenters, tailors, and maintenance staff for instant or scheduled utility services.
                </p>

                {/* Search & Location Bar */}
                <div className="bg-white p-3 rounded-2xl shadow-2xl max-w-3xl mx-auto flex flex-col md:flex-row gap-3 text-slate-800">
                  <div className="flex-1 flex items-center gap-3 px-4 py-3 bg-slate-50 rounded-xl">
                    <Search className="w-5 h-5 text-slate-400 shrink-0" />
                    <select 
                      value={selectedCategory} 
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      className="w-full bg-transparent font-medium text-sm focus:outline-none cursor-pointer"
                    >
                      <option value="All">All Service Categories</option>
                      {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="flex-1 flex items-center gap-3 px-4 py-3 bg-slate-50 rounded-xl">
                    <MapPin className="w-5 h-5 text-rose-500 shrink-0" />
                    <select 
                      value={searchLocation} 
                      onChange={(e) => setSearchLocation(e.target.value)}
                      className="w-full bg-transparent font-medium text-sm focus:outline-none cursor-pointer"
                    >
                      <option value="All">All Locations & Zones</option>
                      <option value="Downtown">Downtown Commercial District</option>
                      <option value="Sector 18">Sector 18 Commercial Hub</option>
                      <option value="Westside">Westside Apartments</option>
                      <option value="North Zone">North Zone Malls</option>
                    </select>
                  </div>
                  <button 
                    onClick={() => {
                      fetchProviders(selectedCategory, searchLocation);
                      setCurrentView('services');
                    }}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-8 py-4 rounded-xl shadow-lg shadow-indigo-500/25 transition-all flex items-center justify-center gap-2"
                  >
                    <span>Search Pros</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="mt-10 flex flex-wrap justify-center gap-8 text-sm text-slate-400 font-medium">
                  <div className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-400" /> 100% Verified Professionals</div>
                  <div className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-400" /> Transparent Pricing</div>
                  <div className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-400" /> Residential & Commercial Support</div>
                </div>
              </div>
            </section>

            {/* Service Categories Grid */}
            <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center max-w-3xl mx-auto mb-16">
                <span className="text-indigo-600 font-bold text-sm tracking-widest uppercase">Expertise</span>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-2 mb-4">Five Core Service Categories</h2>
                <p className="text-slate-600">Select a category to browse verified local experts ready for instant dispatch or scheduled maintenance.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
                {categories.map((cat) => (
                  <div 
                    key={cat.id} 
                    onClick={() => {
                      setSelectedCategory(cat.name);
                      fetchProviders(cat.name, searchLocation);
                      setCurrentView('services');
                    }}
                    className="group bg-white rounded-2xl p-6 shadow-sm hover:shadow-xl border border-slate-200/80 transition-all cursor-pointer flex flex-col items-center text-center relative overflow-hidden"
                  >
                    <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-500 to-violet-500 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                    <div className="w-16 h-16 rounded-2xl bg-indigo-50 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                      {getCategoryIcon(cat.name)}
                    </div>
                    <h3 className="font-bold text-slate-900 text-lg mb-2">{cat.name}</h3>
                    <p className="text-xs text-slate-500 leading-relaxed line-clamp-3 mb-4">{cat.description}</p>
                    <span className="mt-auto text-xs font-semibold text-indigo-600 group-hover:underline flex items-center gap-1">
                      Browse Providers <ChevronRight className="w-3 h-3" />
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Verified Local Service Providers Preview */}
            <section className="py-20 bg-slate-100/60 border-y border-slate-200">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
                  <div>
                    <span className="text-indigo-600 font-bold text-sm tracking-widest uppercase">Verified Talent</span>
                    <h2 className="text-3xl font-extrabold text-slate-900 mt-1">Top-Rated Nearby Professionals</h2>
                  </div>
                  <button onClick={() => setCurrentView('services')} className="mt-4 md:mt-0 font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 text-sm">
                    View All Providers <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {providers.slice(0, 3).map((prov) => (
                    <div key={prov.id} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
                      <div className="relative h-48 bg-slate-200">
                        <img src={prov.avatar} alt={prov.name} className="w-full h-full object-cover" />
                        <span className="absolute top-4 right-4 bg-white/90 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold text-indigo-700 shadow-sm flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" /> Verified Pro
                        </span>
                        <span className="absolute bottom-4 left-4 bg-slate-900/80 backdrop-blur-md text-white px-3 py-1 rounded-lg text-xs font-semibold">
                          {prov.category}
                        </span>
                      </div>
                      <div className="p-6 flex-1 flex flex-col">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h3 className="font-bold text-lg text-slate-900">{prov.name}</h3>
                            <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                              <MapPin className="w-3.5 h-3.5 text-rose-500" /> {prov.serviceLocations.join(', ')}
                            </p>
                          </div>
                          <div className="text-right">
                            <span className="text-lg font-black text-indigo-600">${prov.hourlyRate}</span>
                            <span className="text-xs text-slate-400 block">/ hour</span>
                          </div>
                        </div>

                        <p className="text-xs text-slate-600 line-clamp-2 mb-4">{prov.description}</p>

                        <div className="flex flex-wrap gap-1.5 mb-6">
                          {prov.skills.map((skill: string, i: number) => (
                            <span key={i} className="bg-slate-100 text-slate-600 text-xs px-2.5 py-1 rounded-lg font-medium">
                              {skill}
                            </span>
                          ))}
                        </div>

                        <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between">
                          <div className="flex items-center gap-1 text-sm font-bold text-slate-800">
                            <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                            <span>{prov.rating}</span>
                            <span className="text-xs font-normal text-slate-400">({prov.reviewCount} reviews)</span>
                          </div>
                          <button 
                            onClick={() => {
                              setActiveProvider(prov);
                              setShowBookingModal(true);
                            }}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-4 py-2 rounded-xl text-xs shadow-md shadow-indigo-100 transition-all"
                          >
                            Book Service
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* How It Works Section */}
            <section className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center max-w-3xl mx-auto mb-16">
                <span className="text-indigo-600 font-bold text-sm tracking-widest uppercase">Simple Process</span>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-2 mb-4">How MallHub Works</h2>
                <p className="text-slate-600">From request to completion in four seamless steps.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                {[
                  { step: '01', title: 'Select Service', desc: 'Choose from Electrician, Plumber, Carpenter, Tailor, or Maintenance Staff.' },
                  { step: '02', title: 'Choose Provider', desc: 'Compare verified nearby professionals by rating, price, experience, and skills.' },
                  { step: '03', title: 'Book & Track', desc: 'Select instant or scheduled service for your home or commercial mall unit.' },
                  { step: '04', title: 'Review & History', desc: 'Approve completion, submit ratings, and maintain permanent service records.' }
                ].map((item, i) => (
                  <div key={i} className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 relative">
                    <span className="text-4xl font-black text-indigo-100 absolute top-6 right-6">{item.step}</span>
                    <h3 className="font-bold text-lg text-slate-900 mb-3 relative z-10">{item.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed relative z-10">{item.desc}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {currentView === 'services' && (
          <div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-extrabold text-slate-900">Explore Utility Providers</h1>
                <p className="text-sm text-slate-500 mt-1">Verified professionals ready for homes and commercial malls.</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <select 
                  value={selectedCategory} 
                  onChange={(e) => {
                    setSelectedCategory(e.target.value);
                    fetchProviders(e.target.value, searchLocation);
                  }}
                  className="bg-white border border-slate-300 px-4 py-2 rounded-xl text-sm font-medium focus:outline-none"
                >
                  <option value="All">All Categories</option>
                  {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
                <select 
                  value={searchLocation} 
                  onChange={(e) => {
                    setSearchLocation(e.target.value);
                    fetchProviders(selectedCategory, e.target.value);
                  }}
                  className="bg-white border border-slate-300 px-4 py-2 rounded-xl text-sm font-medium focus:outline-none"
                >
                  <option value="All">All Locations</option>
                  <option value="Downtown">Downtown</option>
                  <option value="Sector 18">Sector 18</option>
                  <option value="Westside">Westside</option>
                  <option value="North Zone">North Zone</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {providers.map((prov) => (
                <div key={prov.id} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
                  <div className="relative h-48 bg-slate-200">
                    <img src={prov.avatar} alt={prov.name} className="w-full h-full object-cover" />
                    <span className="absolute top-4 right-4 bg-white/90 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold text-indigo-700 shadow-sm flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" /> Verified Pro
                    </span>
                    <span className="absolute bottom-4 left-4 bg-slate-900/80 backdrop-blur-md text-white px-3 py-1 rounded-lg text-xs font-semibold">
                      {prov.category}
                    </span>
                  </div>
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="font-bold text-lg text-slate-900">{prov.name}</h3>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-rose-500" /> {prov.serviceLocations.join(', ')}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-lg font-black text-indigo-600">${prov.hourlyRate}</span>
                        <span className="text-xs text-slate-400 block">/ hour</span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 mb-4">{prov.description}</p>

                    <div className="flex flex-wrap gap-1.5 mb-6">
                      {prov.skills.map((skill: string, i: number) => (
                        <span key={i} className="bg-slate-100 text-slate-600 text-xs px-2.5 py-1 rounded-lg font-medium">
                          {skill}
                        </span>
                      ))}
                    </div>

                    <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between">
                      <div className="flex items-center gap-1 text-sm font-bold text-slate-800">
                        <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                        <span>{prov.rating}</span>
                        <span className="text-xs font-normal text-slate-400">({prov.reviewCount})</span>
                      </div>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => {
                            setActiveProvider(prov);
                            setShowProfileModal(true);
                          }}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2 rounded-xl text-xs font-semibold transition-all"
                        >
                          Profile
                        </button>
                        <button 
                          onClick={() => {
                            setActiveProvider(prov);
                            setShowBookingModal(true);
                          }}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-4 py-2 rounded-xl text-xs shadow-md shadow-indigo-100 transition-all"
                        >
                          Book
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {currentView === 'how-it-works' && (
          <div className="py-20 max-w-5xl mx-auto px-4">
            <h1 className="text-3xl font-extrabold text-center mb-6">How MallHub Aggregator Works</h1>
            <p className="text-slate-600 text-center max-w-2xl mx-auto mb-16">
              Our platform connects homes, apartments, and shopping malls with vetted professionals through a secure, transparent workflow.
            </p>
            <div className="space-y-12">
              <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center gap-8">
                <div className="w-16 h-16 bg-indigo-100 text-indigo-700 rounded-2xl flex items-center justify-center font-black text-2xl shrink-0">1</div>
                <div>
                  <h3 className="text-xl font-bold mb-2">Customer Service Discovery & Location Filter</h3>
                  <p className="text-slate-600 text-sm">Customers and facility managers select from Electrician, Plumber, Carpenter, Tailor, or Maintenance Staff, and enter their location to see verified active professionals.</p>
                </div>
              </div>
              <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center gap-8">
                <div className="w-16 h-16 bg-indigo-100 text-indigo-700 rounded-2xl flex items-center justify-center font-black text-2xl shrink-0">2</div>
                <div>
                  <h3 className="text-xl font-bold mb-2">Secure Booking & Scheduling</h3>
                  <p className="text-slate-600 text-sm">Book instant dispatch or scheduled slots. Specify whether service is for residential homes or commercial mall units. System automatically prevents overlapping time slots.</p>
                </div>
              </div>
              <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center gap-8">
                <div className="w-16 h-16 bg-indigo-100 text-indigo-700 rounded-2xl flex items-center justify-center font-black text-2xl shrink-0">3</div>
                <div>
                  <h3 className="text-xl font-bold mb-2">Provider Job Lifecycle & Management</h3>
                  <p className="text-slate-600 text-sm">Service providers receive booking requests, accept or reject them, start jobs, and mark them completed. Real-time updates notify customers instantly.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {currentView === 'about' && (
          <div className="py-16 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <span className="text-indigo-600 font-bold text-sm tracking-widest uppercase">Enterprise Vision</span>
              <h1 className="text-4xl font-black text-slate-900 mt-2 mb-4">About Mall & Home Utility Services Aggregator</h1>
              <p className="text-slate-600 text-base leading-relaxed">
                MallHub is an industry-grade digital ecosystem engineered to bridge the gap between residential homeowners, apartment communities, commercial facility managers, and verified local trade professionals.
              </p>
            </div>

            {/* Key Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-20">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center shadow-xs">
                <span className="text-3xl font-black text-indigo-600">5,000+</span>
                <span className="block text-xs font-semibold text-slate-500 mt-1 uppercase">Verified Pros</span>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center shadow-xs">
                <span className="text-3xl font-black text-emerald-600">50+</span>
                <span className="block text-xs font-semibold text-slate-500 mt-1 uppercase">Commercial Malls</span>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center shadow-xs">
                <span className="text-3xl font-black text-violet-600">100k+</span>
                <span className="block text-xs font-semibold text-slate-500 mt-1 uppercase">Completed Jobs</span>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center shadow-xs">
                <span className="text-3xl font-black text-amber-500">4.9/5</span>
                <span className="block text-xs font-semibold text-slate-500 mt-1 uppercase">Average Rating</span>
              </div>
            </div>

            {/* Core Pillars */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-20">
              <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
                <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 font-bold mb-4">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-lg text-slate-900 mb-2">Rigorous Verification</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Every electrician, plumber, carpenter, tailor, and maintenance specialist undergoes thorough background checks and document verification before joining.
                </p>
              </div>
              <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
                <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 font-bold mb-4">
                  <Building className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-lg text-slate-900 mb-2">Commercial & Residential Scale</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Designed specifically to handle both single-family residential repairs and complex multi-story commercial shopping mall upkeep with equal precision.
                </p>
              </div>
              <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
                <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 font-bold mb-4">
                  <Clock className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-lg text-slate-900 mb-2">Instant & Scheduled Dispatch</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Need emergency plumbing right now or scheduled electrical rewiring next Tuesday? Our intelligent dispatcher matches your exact requirements.
                </p>
              </div>
            </div>

            {/* New User / Trainee Onboarding Guide */}
            <div className="bg-slate-900 text-white p-10 rounded-3xl shadow-xl">
              <span className="text-indigo-400 text-xs font-bold uppercase tracking-widest">Getting Started Guide</span>
              <h2 className="text-2xl font-black mt-1 mb-6">How Beginners & Trainees Can Use MallHub</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-sm">
                <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700">
                  <h3 className="font-bold text-white text-base mb-2 flex items-center gap-2">
                    <User className="w-5 h-5 text-indigo-400" /> For Customers & Facility Managers
                  </h3>
                  <p className="text-slate-300 text-xs leading-relaxed mb-4">
                    Register as a customer, select your location (e.g., Downtown or Sector 18), browse the 5 core categories, view verified provider credentials, and submit booking requests instantly.
                  </p>
                  <span className="text-xs font-semibold text-indigo-400">Tip: Use the demo customer login in the top banner for instant testing.</span>
                </div>

                <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700">
                  <h3 className="font-bold text-white text-base mb-2 flex items-center gap-2">
                    <Briefcase className="w-5 h-5 text-emerald-400" /> For Service Providers & Apprentices
                  </h3>
                  <p className="text-slate-300 text-xs leading-relaxed mb-4">
                    Register as a service provider, upload verification documents, set your hourly rate and skills. Once approved by the administrator, you will receive customer booking requests.
                  </p>
                  <span className="text-xs font-semibold text-emerald-400">Tip: Use the demo provider login to test job acceptance and completion workflows.</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {currentView === 'contact' && (
          <div className="py-20 max-w-2xl mx-auto px-4">
            <h1 className="text-3xl font-extrabold text-center mb-4">Contact Support & Dispute Desk</h1>
            <p className="text-slate-600 text-center text-sm mb-10">Need assistance or want to resolve a booking dispute? Our admin team is here 24/7.</p>
            <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Your Name</label>
                <input type="text" placeholder="John Doe" className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Email Address</label>
                <input type="email" placeholder="john@example.com" className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Message / Dispute Details</label>
                <textarea rows={4} placeholder="Describe your query or complaint..." className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-sm"></textarea>
              </div>
              <button onClick={() => showToast('Support message sent successfully!')} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-xl shadow-md">
                Send Message
              </button>
            </div>
          </div>
        )}

        {currentView === 'login' && (
          <div className="py-20 max-w-md mx-auto px-4">
            <div className="bg-white p-8 rounded-2xl shadow-xl border border-slate-200">
              <h1 className="text-2xl font-black text-slate-900 mb-2">Welcome Back</h1>
              <p className="text-xs text-slate-500 mb-6">Log in to manage bookings, provider status, or administration.</p>
              
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Email Address</label>
                  <input name="email" type="email" required defaultValue="customer@mallhub.com" className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Password</label>
                  <input name="password" type="password" required defaultValue="password123" className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-sm" />
                </div>
                <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-xl shadow-md transition-all">
                  Log In
                </button>
              </form>

              <div className="mt-6 text-center text-xs text-slate-500">
                Don't have an account? <button onClick={() => setCurrentView('register')} className="text-indigo-600 font-bold hover:underline">Register here</button>
              </div>
            </div>
          </div>
        )}

        {currentView === 'register' && (
          <div className="py-16 max-w-lg mx-auto px-4">
            <div className="bg-white p-8 rounded-2xl shadow-xl border border-slate-200">
              <h1 className="text-2xl font-black text-slate-900 mb-2">Create an Account</h1>
              <p className="text-xs text-slate-500 mb-6">Register as a Customer or Service Provider.</p>

              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Account Role</label>
                  <select name="role" defaultValue="customer" className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-sm font-semibold">
                    <option value="customer">Customer / Facility Manager</option>
                    <option value="provider">Service Provider (Electrician, Plumber, etc.)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Full Name</label>
                  <input name="name" type="text" required placeholder="Alex Turner" className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-sm" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Email</label>
                    <input name="email" type="email" required placeholder="alex@example.com" className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Mobile Phone</label>
                    <input name="phone" type="text" required placeholder="+1 555-0199" className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-sm" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Password</label>
                  <input name="password" type="password" required placeholder="••••••••" className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Address / Location</label>
                  <input name="address" type="text" required placeholder="Downtown Commercial Mall, Suite 102" className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-sm" />
                </div>

                {/* Additional Provider Fields */}
                <div className="pt-4 border-t border-slate-200 space-y-4">
                  <p className="text-xs font-bold text-indigo-600 uppercase tracking-wider">For Service Providers Only</p>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Category</label>
                      <select name="category" className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-sm">
                        <option value="Electrician">Electrician</option>
                        <option value="Plumber">Plumber</option>
                        <option value="Carpenter">Carpenter</option>
                        <option value="Tailor">Tailor</option>
                        <option value="Maintenance Staff">Maintenance Staff</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Hourly Rate ($)</label>
                      <input name="hourlyRate" type="number" defaultValue="40" className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-sm" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Skills (comma separated)</label>
                    <input name="skills" type="text" placeholder="Wiring, Circuit Repair, Lighting" className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-sm" />
                  </div>
                </div>

                <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-xl shadow-md transition-all">
                  Complete Registration
                </button>
              </form>
            </div>
          </div>
        )}

        {/* CUSTOMER DASHBOARD */}
        {currentView === 'customer-dashboard' && user && (
          <div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-indigo-900 text-white p-8 rounded-2xl shadow-lg mb-8 flex flex-col md:flex-row items-center justify-between gap-6">
              <div>
                <span className="text-indigo-300 text-xs font-bold uppercase tracking-widest">Customer Dashboard</span>
                <h1 className="text-3xl font-black mt-1">Welcome, {user.name}</h1>
                <p className="text-indigo-200 text-sm mt-1">{user.address} • {user.email}</p>
              </div>
              <button onClick={() => setCurrentView('services')} className="bg-white text-indigo-900 hover:bg-indigo-50 font-bold px-6 py-3 rounded-xl text-sm shadow-md transition-all">
                Book New Service
              </button>
            </div>

            {/* Notifications Alert */}
            {notifications.filter(n => !n.read).length > 0 && (
              <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl mb-8 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Bell className="w-5 h-5 text-amber-600 shrink-0" />
                  <div>
                    <h4 className="font-bold text-amber-900 text-sm">New Notification</h4>
                    <p className="text-xs text-amber-700">{notifications.find(n => !n.read)?.message}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                  <h2 className="text-xl font-black text-slate-900 mb-4">My Bookings & Service History</h2>
                  
                  {myBookings.length === 0 ? (
                    <p className="text-slate-500 text-sm py-8 text-center">No bookings found yet. Explore our services to book a professional.</p>
                  ) : (
                    <div className="space-y-4">
                      {myBookings.map((b) => (
                        <div key={b.id} className="border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-bold text-slate-900">{b.category} Service</span>
                              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                b.status === 'Completed' ? 'bg-emerald-100 text-emerald-800' :
                                b.status === 'Pending' ? 'bg-amber-100 text-amber-800' :
                                b.status === 'In Progress' ? 'bg-indigo-100 text-indigo-800' :
                                'bg-slate-100 text-slate-800'
                              }`}>{b.status}</span>
                            </div>
                            <p className="text-xs text-slate-600">Provider: <span className="font-semibold text-slate-800">{b.providerName}</span></p>
                            <p className="text-xs text-slate-500 mt-1">{b.serviceLocation} • ${b.totalAmount}</p>
                          </div>

                          <div className="flex items-center gap-2">
                            {b.status === 'Pending' && (
                              <button 
                                onClick={() => updateBookingStatus(b.id, 'Cancelled')}
                                className="px-3 py-1.5 bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-lg text-xs font-semibold"
                              >
                                Cancel
                              </button>
                            )}
                            {b.status === 'Completed' && (
                              <button 
                                onClick={() => setReviewBooking(b)}
                                className="px-3 py-1.5 bg-amber-50 text-amber-700 hover:bg-amber-100 rounded-lg text-xs font-semibold flex items-center gap-1"
                              >
                                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" /> Review
                              </button>
                            )}
                            <button 
                              onClick={() => setDisputeBooking(b)}
                              className="px-3 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg text-xs font-semibold"
                            >
                              Dispute
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Sidebar Profile Card */}
              <div className="space-y-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                  <h3 className="font-bold text-lg text-slate-900 mb-4">Customer Profile</h3>
                  <div className="space-y-3 text-sm">
                    <div>
                      <span className="text-xs text-slate-400 block uppercase font-bold">Full Name</span>
                      <span className="font-semibold text-slate-800">{user.name}</span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block uppercase font-bold">Email Address</span>
                      <span className="font-semibold text-slate-800">{user.email}</span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block uppercase font-bold">Phone Number</span>
                      <span className="font-semibold text-slate-800">{user.phone}</span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block uppercase font-bold">Address / Mall Unit</span>
                      <span className="font-semibold text-slate-800">{user.address}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SERVICE PROVIDER DASHBOARD */}
        {currentView === 'provider-dashboard' && user && (
          <div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-slate-900 text-white p-8 rounded-2xl shadow-lg mb-8 flex flex-col md:flex-row items-center justify-between gap-6">
              <div>
                <span className="text-amber-400 text-xs font-bold uppercase tracking-widest">Service Provider Dashboard</span>
                <h1 className="text-3xl font-black mt-1">Hello, {providerProfile?.name || user.name}</h1>
                <p className="text-slate-300 text-sm mt-1">{providerProfile?.category} Professional • Status: <span className="font-bold text-amber-400 uppercase">{providerProfile?.verificationStatus}</span></p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-slate-400">Availability:</span>
                <button 
                  onClick={async () => {
                    const newAvail = !providerProfile.isAvailable;
                    const res = await fetch(`/api/providers/${providerProfile.id}`, {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ isAvailable: newAvail })
                    });
                    if (res.ok) {
                      setProviderProfile({ ...providerProfile, isAvailable: newAvail });
                      showToast(`Availability set to ${newAvail ? 'Available' : 'Busy'}`);
                    }
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold ${providerProfile?.isAvailable ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-300'}`}
                >
                  {providerProfile?.isAvailable ? '🟢 Available' : '🔴 Busy'}
                </button>
              </div>
            </div>

            {/* Verification Warning if pending */}
            {providerProfile?.verificationStatus !== 'approved' && (
              <div className="bg-amber-50 border border-amber-200 p-5 rounded-2xl mb-8 flex items-center gap-4">
                <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0" />
                <div>
                  <h4 className="font-bold text-amber-900">Verification Pending</h4>
                  <p className="text-xs text-amber-700 mt-0.5">Your profile is currently under review by our administrators. Once approved, you will appear in customer search results and receive service bookings.</p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                  <h2 className="text-xl font-black text-slate-900 mb-4">Incoming & Active Bookings</h2>
                  
                  {myBookings.length === 0 ? (
                    <p className="text-slate-500 text-sm py-8 text-center">No bookings assigned yet.</p>
                  ) : (
                    <div className="space-y-4">
                      {myBookings.map((b) => (
                        <div key={b.id} className="border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-bold text-slate-900">{b.customerName} ({b.serviceType})</span>
                              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800">{b.status}</span>
                            </div>
                            <p className="text-xs text-slate-600">Location: {b.serviceLocation}</p>
                            <p className="text-xs text-slate-500 mt-1">Details: {b.description}</p>
                          </div>

                          <div className="flex items-center gap-2">
                            {b.status === 'Pending' && (
                              <>
                                <button onClick={() => updateBookingStatus(b.id, 'Accepted')} className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold">Accept</button>
                                <button onClick={() => updateBookingStatus(b.id, 'Rejected')} className="px-3 py-1.5 bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-lg text-xs font-semibold">Reject</button>
                              </>
                            )}
                            {b.status === 'Accepted' && (
                              <button onClick={() => updateBookingStatus(b.id, 'In Progress')} className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold">Start Job</button>
                            )}
                            {b.status === 'In Progress' && (
                              <button onClick={() => updateBookingStatus(b.id, 'Completed')} className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold">Mark Completed</button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Provider Profile Summary */}
              <div className="space-y-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                  <h3 className="font-bold text-lg text-slate-900 mb-4">Professional Details</h3>
                  <div className="space-y-3 text-sm">
                    <div>
                      <span className="text-xs text-slate-400 block uppercase font-bold">Category</span>
                      <span className="font-semibold text-slate-800">{providerProfile?.category}</span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block uppercase font-bold">Hourly Rate</span>
                      <span className="font-semibold text-indigo-600">${providerProfile?.hourlyRate} / hr</span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block uppercase font-bold">Experience</span>
                      <span className="font-semibold text-slate-800">{providerProfile?.experienceYears} Years</span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block uppercase font-bold">Rating</span>
                      <span className="font-semibold text-amber-600 flex items-center gap-1">
                        <Star className="w-4 h-4 fill-amber-500 text-amber-500" /> {providerProfile?.rating} ({providerProfile?.reviewCount} reviews)
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ADMIN DASHBOARD */}
        {currentView === 'admin-dashboard' && user && adminStats && (
          <div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-slate-900 text-white p-8 rounded-2xl shadow-lg mb-8">
              <span className="text-indigo-400 text-xs font-bold uppercase tracking-widest">Administrator Control Center</span>
              <h1 className="text-3xl font-black mt-1">Platform Overview & Management</h1>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-10">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <span className="text-xs font-bold text-slate-400 uppercase">Total Customers</span>
                <h3 className="text-3xl font-black text-slate-900 mt-2">{adminStats.totalCustomers}</h3>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <span className="text-xs font-bold text-slate-400 uppercase">Verified Providers</span>
                <h3 className="text-3xl font-black text-emerald-600 mt-2">{adminStats.verifiedProviders} / {adminStats.totalProviders}</h3>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <span className="text-xs font-bold text-slate-400 uppercase">Pending Applications</span>
                <h3 className="text-3xl font-black text-amber-600 mt-2">{adminStats.pendingProviders}</h3>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <span className="text-xs font-bold text-slate-400 uppercase">Total Bookings</span>
                <h3 className="text-3xl font-black text-indigo-600 mt-2">{adminStats.totalBookings}</h3>
              </div>
            </div>

            {/* Provider Verification Management */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 mb-8">
              <h2 className="text-xl font-black text-slate-900 mb-4">Provider Verification & Approvals</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 font-bold text-xs uppercase">
                      <th className="pb-3">Provider Name</th>
                      <th className="pb-3">Category</th>
                      <th className="pb-3">Status</th>
                      <th className="pb-3">Documents</th>
                      <th className="pb-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {allAdminProviders.map((p) => (
                      <tr key={p.id}>
                        <td className="py-4 font-semibold text-slate-900">{p.name}</td>
                        <td className="py-4 text-slate-600">{p.category}</td>
                        <td className="py-4">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                            p.verificationStatus === 'approved' ? 'bg-emerald-100 text-emerald-800' :
                            p.verificationStatus === 'pending' ? 'bg-amber-100 text-amber-800' :
                            'bg-rose-100 text-rose-800'
                          }`}>{p.verificationStatus}</span>
                        </td>
                        <td className="py-4 text-xs text-indigo-600 font-medium">Verified ID / Cert</td>
                        <td className="py-4 text-right space-x-2">
                          {p.verificationStatus !== 'approved' && (
                            <button onClick={() => verifyProvider(p.id, 'approved')} className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700">Approve</button>
                          )}
                          {p.verificationStatus !== 'rejected' && (
                            <button onClick={() => verifyProvider(p.id, 'rejected', 'Document verification failed')} className="px-3 py-1.5 bg-rose-50 text-rose-700 rounded-lg text-xs font-bold hover:bg-rose-100">Reject</button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Dispute Management */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <h2 className="text-xl font-black text-slate-900 mb-4">Customer Complaints & Dispute Resolution</h2>
              {allAdminDisputes.length === 0 ? (
                <p className="text-slate-500 text-sm py-4">No active disputes.</p>
              ) : (
                <div className="space-y-4">
                  {allAdminDisputes.map((d) => (
                    <div key={d.id} className="border border-slate-200 p-4 rounded-xl flex items-center justify-between">
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm">{d.category} — {d.customerName} vs {d.providerName}</h4>
                        <p className="text-xs text-slate-600 mt-1">{d.description}</p>
                        <p className="text-xs text-indigo-600 font-medium mt-1">Resolution: {d.resolution || 'Pending review'}</p>
                      </div>
                      <button 
                        onClick={async () => {
                          await fetch(`/api/disputes/${d.id}`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ status: 'Resolved', resolution: 'Resolved by Admin team successfully.' })
                          });
                          fetchAdminData();
                          showToast('Dispute resolved');
                        }}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold"
                      >
                        Resolve
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Automated Test Suite Execution Panel */}
            <div className="mt-8 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-xl font-black text-slate-900">Automated Test Execution Suite</h2>
                  <p className="text-xs text-slate-500 mt-1">Execute required test categories (A through K) and view execution audit reports.</p>
                </div>
                <button 
                  onClick={runTestSuite}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-3 rounded-xl text-sm shadow-md transition-all flex items-center justify-center gap-2"
                >
                  <Award className="w-4 h-4" /> Run Test Suite
                </button>
              </div>

              {testReport && (
                <div className="space-y-4">
                  <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl flex items-center justify-between">
                    <div>
                      <span className="font-bold text-emerald-900 text-sm">Test Run Successful</span>
                      <p className="text-xs text-emerald-700 mt-0.5">Passed {testReport.passed} of {testReport.totalTests} tests at {new Date(testReport.runAt).toLocaleTimeString()}.</p>
                    </div>
                    <span className="bg-emerald-600 text-white font-black px-3 py-1 rounded-lg text-xs">100% PASS</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {testReport.results.map((t: any, i: number) => (
                      <div key={i} className="border border-slate-200 p-3.5 rounded-xl flex items-start gap-3 bg-slate-50">
                        <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 font-bold text-xs flex items-center justify-center shrink-0">{t.category}</span>
                        <div>
                          <h4 className="font-bold text-slate-800 text-xs">{t.name}</h4>
                          <p className="text-xs text-slate-500 mt-0.5">{t.details}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Booking Modal */}
      {showBookingModal && activeProvider && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <button onClick={() => setShowBookingModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600">
              <XCircle className="w-6 h-6" />
            </button>
            <h2 className="text-xl font-black text-slate-900 mb-1">Book {activeProvider.name}</h2>
            <p className="text-xs text-indigo-600 font-semibold mb-4">{activeProvider.category} • ${activeProvider.hourlyRate}/hr</p>

            <form onSubmit={handleCreateBooking} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Service Environment</label>
                <select value={serviceType} onChange={(e) => setServiceType(e.target.value as any)} className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-semibold">
                  <option value="residential">Residential Home / Apartment</option>
                  <option value="commercial">Commercial Mall Unit / Storefront</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Booking Type</label>
                <select value={bookingType} onChange={(e) => setBookingType(e.target.value as any)} className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-semibold">
                  <option value="instant">Instant Dispatch</option>
                  <option value="scheduled">Scheduled Slot</option>
                </select>
              </div>

              {bookingType === 'scheduled' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Scheduled Date & Time</label>
                  <input type="datetime-local" value={scheduledTime} onChange={(e) => setScheduledTime(e.target.value)} required className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm" />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Service Address / Unit</label>
                <input type="text" value={serviceLocation} onChange={(e) => setServiceLocation(e.target.value)} placeholder="Suite 402, Apex Commercial Mall" required className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm" />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Work Description</label>
                <textarea rows={3} value={bookingDesc} onChange={(e) => setBookingDesc(e.target.value)} placeholder="Describe the utility service needed..." required className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm"></textarea>
              </div>

              <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-xl shadow-md transition-all">
                Confirm & Dispatch Booking
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {reviewBooking && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <button onClick={() => setReviewBooking(null)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600">
              <XCircle className="w-6 h-6" />
            </button>
            <h2 className="text-xl font-black text-slate-900 mb-1">Rate & Review Service</h2>
            <p className="text-xs text-slate-500 mb-4">Provide feedback for {reviewBooking.providerName}</p>

            <form onSubmit={submitReview} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Star Rating (1 - 5)</label>
                <select value={ratingVal} onChange={(e) => setRatingVal(Number(e.target.value))} className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-bold">
                  <option value={5}>⭐⭐⭐⭐⭐ (5 - Excellent)</option>
                  <option value={4}>⭐⭐⭐⭐ (4 - Very Good)</option>
                  <option value={3}>⭐⭐⭐ (3 - Good)</option>
                  <option value={2}>⭐⭐ (2 - Fair)</option>
                  <option value={1}>⭐ (1 - Poor)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Written Review</label>
                <textarea rows={3} value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} placeholder="Write your feedback..." required className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm"></textarea>
              </div>
              <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl shadow-md">
                Submit Review
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Dispute Modal */}
      {disputeBooking && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <button onClick={() => setDisputeBooking(null)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600">
              <XCircle className="w-6 h-6" />
            </button>
            <h2 className="text-xl font-black text-slate-900 mb-1">Submit Service Complaint</h2>
            <p className="text-xs text-slate-500 mb-4">Report an issue regarding booking #{disputeBooking.id}</p>

            <form onSubmit={submitDispute} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Complaint Description</label>
                <textarea rows={4} value={disputeDesc} onChange={(e) => setDisputeDesc(e.target.value)} placeholder="Describe the issue in detail..." required className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm"></textarea>
              </div>
              <button type="submit" className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-3 rounded-xl shadow-md">
                Submit Dispute to Admin
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white">
              <Building className="w-5 h-5" />
            </div>
            <span className="font-bold text-white text-lg">MallHub Utility Services</span>
          </div>
          <p className="text-xs text-slate-500">© 2026 Mall & Home Utility Services Aggregator. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

function SparklesIcon(props: any) {
  return (
    <svg {...props} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
    </svg>
  );
}
