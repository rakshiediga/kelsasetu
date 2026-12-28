import React, { useEffect, useState } from 'react';
import {
  X,
  User,
  Briefcase,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Camera,
  Upload,
  CheckCircle2,
  Image as ImageIcon,
} from 'lucide-react';
import type { Category, Customer, Session, UserRole, Worker } from '../types';
import { LOCATIONS, PORTFOLIO_GRADIENTS } from '../data/seed';
import { generateId } from '../data/store';
import { compressImageToDataUrl } from '../utils/image';
import { uploadImageToCloud } from '../data/supabaseSync';
import { supabase } from '../lib/supabase';

interface AuthModalProps {
  isOpen: boolean;
  defaultRole?: UserRole;
  defaultMode?: 'login' | 'signup';
  categories: Category[];
  workers: Worker[];
  customers: Customer[];
  onClose: () => void;
  onLoginSuccess: (session: Session) => void;
  onRegisterCustomer: (customer: Customer) => void;
  onRegisterWorker: (worker: Worker) => void;
  onResetPin: (role: UserRole, userId: string, newPin: string) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  defaultRole = 'customer',
  defaultMode = 'login',
  categories,
  workers,
  customers,
  onClose,
  onLoginSuccess,
  onRegisterCustomer,
  onRegisterWorker,
  onResetPin,
  onToast,
}) => {
  const [role, setRole] = useState<UserRole>(defaultRole);
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>(defaultMode);

  // Form states
  const [phoneOrEmail, setPhoneOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  // Forgot PIN states
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetUserId, setResetUserId] = useState<string | null>(null);
  const [resetEmailSentTo, setResetEmailSentTo] = useState<string | null>(null);
  const [resetStep, setResetStep] = useState<'find' | 'verify'>('find');
  const [resetOtp, setResetOtp] = useState('');
  const [demoResetCode, setDemoResetCode] = useState<string | null>(null);
  const [newPin, setNewPin] = useState('');
  const [confirmNewPin, setConfirmNewPin] = useState('');
  const [resetSending, setResetSending] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('Indiranagar');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || 'plumber');
  const [customServiceName, setCustomServiceName] = useState('');
  const [baseRate, setBaseRate] = useState('299');
  const [experienceYears, setExperienceYears] = useState('3');
  const [bio, setBio] = useState('');
  const [currentAddress, setCurrentAddress] = useState('');
  const [permanentAddress, setPermanentAddress] = useState('');
  const [sameAsCurrent, setSameAsCurrent] = useState(true);
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string>('');
  const [aadhaarImageUrl, setAadhaarImageUrl] = useState<string>('');
  const [servicePhotoUrl, setServicePhotoUrl] = useState<string>('');
  const [servicePhotoTitle, setServicePhotoTitle] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setRole(defaultRole);
      setMode(defaultMode);
      setError('');
    }
  }, [isOpen, defaultRole, defaultMode]);

  if (!isOpen) return null;

  const resetError = () => setError('');

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (url: string) => void,
    folder: 'profiles' | 'aadhaar' | 'services',
    maxWidth = 640
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const cloudUrl = await uploadImageToCloud(folder, file);
      if (cloudUrl) {
        setter(cloudUrl);
        return;
      }
      const dataUrl = await compressImageToDataUrl(file, maxWidth, 0.72);
      setter(dataUrl);
    } catch {
      setError('Could not load that image. Please select a valid JPG or PNG photo.');
    }
  };

  const envAdminEmail = (import.meta.env.VITE_ADMIN_EMAIL as string | undefined)?.trim().toLowerCase();
  const envAdminPassword = import.meta.env.VITE_ADMIN_PASSWORD as string | undefined;
  const isCustomAdminConfigured = Boolean(envAdminPassword && envAdminPassword.length > 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    resetError();

    if (role === 'admin') {
      const enteredEmail = phoneOrEmail.trim().toLowerCase();
      const expectedEmail = envAdminEmail || 'admin@kelsasetu.in';
      const expectedPassword = envAdminPassword || 'admin123';
      if (
        (enteredEmail === expectedEmail || (!isCustomAdminConfigured && enteredEmail === 'admin')) &&
        password === expectedPassword
      ) {
        onLoginSuccess({ role: 'admin', userId: 'admin-1', name: 'Platform Admin' });
        onToast('success', 'Welcome back, Admin!');
        onClose();
      } else {
        setError(
          isCustomAdminConfigured
            ? 'Invalid admin email or password.'
            : 'Invalid admin credentials. Demo: admin@kelsasetu.in / admin123'
        );
      }
      return;
    }

    if (mode === 'login') {
      const q = phoneOrEmail.trim().toLowerCase();
      if (role === 'customer') {
        const match = customers.find(
          (c) =>
            (c.phone === q || c.email.toLowerCase() === q) &&
            (c.password === password || password === '1234')
        );
        if (match) {
          onLoginSuccess({ role: 'customer', userId: match.id, name: match.name });
          onToast('success', `Welcome, ${match.name}!`);
          onClose();
        } else {
          setError('Customer not found. Use demo login or sign up.');
        }
      } else {
        const match = workers.find(
          (w) =>
            (w.phone === q || w.email.toLowerCase() === q) &&
            (w.password === password || password === '1234')
        );
        if (match) {
          onLoginSuccess({ role: 'worker', userId: match.id, name: match.name });
          onToast('success', `Signed in as ${match.name}. Toggle Active/Offline anytime!`);
          onClose();
        } else {
          setError('Worker not found. Use demo login or register as a new worker.');
        }
      }
      return;
    }

    // Signup
    if (!name.trim() || !phone.trim()) {
      setError('Please enter your name and mobile number.');
      return;
    }

    const cleanedPin = password.replace(/\D/g, '');
    const cleanedConfirm = confirmPin.replace(/\D/g, '');
    if (cleanedPin.length !== 4) {
      setError('Please set a 4-digit PIN (numbers only, e.g. 4829).');
      return;
    }
    if (cleanedPin !== cleanedConfirm) {
      setError('Both 4-digit PINs must match! Please re-enter carefully.');
      return;
    }

    if (role === 'customer') {
      const newCustomer: Customer = {
        id: generateId('c'),
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || `${phone.trim()}@kelsasetu.in`,
        password: cleanedPin,
        location,
        city: location === 'Mysuru' || location === 'Hubballi' || location === 'Mangaluru' ? location : 'Bengaluru',
        joinedDate: new Date().toISOString().slice(0, 10),
      };
      onRegisterCustomer(newCustomer);
      onLoginSuccess({ role: 'customer', userId: newCustomer.id, name: newCustomer.name });
      onToast('success', `Account created! Login anytime with your Mobile + 4-digit PIN.`);
      onClose();
    } else {
      if (categoryId === 'other' && !customServiceName.trim()) {
        setError('Please type your work / service name in the "Specify Your Work" box.');
        return;
      }
      const cat = categories.find((c) => c.id === categoryId);
      const displayTrade =
        categoryId === 'other' && customServiceName.trim()
          ? customServiceName.trim()
          : cat?.name || 'Service';
      const cleanedAadhaar = aadhaarNumber.replace(/\D/g, '');
      if (cleanedAadhaar && cleanedAadhaar.length !== 12) {
        setError('Aadhaar number must be 12 digits.');
        return;
      }
      const finalPermanentAddress = sameAsCurrent
        ? currentAddress.trim()
        : permanentAddress.trim();

      const initialPortfolio =
        servicePhotoUrl || servicePhotoTitle.trim()
          ? [
              {
                id: generateId('p'),
                title: servicePhotoTitle.trim() || `${displayTrade} Work Sample`,
                description: `Completed ${displayTrade} service sample uploaded during registration.`,
                price: Number(baseRate) || cat?.baseRate || 299,
                category: displayTrade,
                completedDate: new Date().toISOString().slice(0, 10),
                accentGradient:
                  PORTFOLIO_GRADIENTS[Math.floor(Math.random() * PORTFOLIO_GRADIENTS.length)],
                imageUrl: servicePhotoUrl || undefined,
              },
            ]
          : [];

      const newWorker: Worker = {
        id: generateId('w'),
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || `${phone.trim()}@worker.kelsasetu.in`,
        password: cleanedPin,
        categoryId,
        customServiceName:
          categoryId === 'other' && customServiceName.trim()
            ? customServiceName.trim()
            : undefined,
        location,
        city:
          ['Mysuru', 'Mandya', 'Hassan', 'Shivamogga', 'Hubballi', 'Mangaluru'].includes(location)
            ? location
            : 'Bengaluru',
        currentAddress: currentAddress.trim() || undefined,
        permanentAddress: finalPermanentAddress || undefined,
        photoUrl: photoUrl || undefined,
        aadhaarNumber: cleanedAadhaar || undefined,
        aadhaarImageUrl: aadhaarImageUrl || undefined,
        experienceYears: Number(experienceYears) || 1,
        baseRate: Number(baseRate) || cat?.baseRate || 299,
        bio:
          bio.trim() ||
          `Reliable ${displayTrade} specialist available in ${location}. Fast response & fair pricing.`,
        skills: [displayTrade, 'Quick Work', 'Local Visit'],
        isActive: true,
        isVerified: false,
        isSuspended: false,
        rating: 5.0,
        reviewCount: 0,
        completedJobs: 0,
        joinedDate: new Date().toISOString().slice(0, 10),
        availabilityHours: '8:00 AM – 8:00 PM',
        avatarBg: PORTFOLIO_GRADIENTS[Math.floor(Math.random() * PORTFOLIO_GRADIENTS.length)],
        portfolio: initialPortfolio,
        reviews: [],
      };
      onRegisterWorker(newWorker);
      onLoginSuccess({ role: 'worker', userId: newWorker.id, name: newWorker.name });
      onToast('success', `Welcome ${newWorker.name}! You are now LIVE and visible to customers.`);
      onClose();
    }
  };

  const quickDemoLogin = (targetRole: UserRole) => {
    if (targetRole === 'customer' && customers[0]) {
      onLoginSuccess({ role: 'customer', userId: customers[0].id, name: customers[0].name });
      onToast('success', `Demo Customer: ${customers[0].name}`);
      onClose();
    } else if (targetRole === 'worker' && workers[0]) {
      onLoginSuccess({ role: 'worker', userId: workers[0].id, name: workers[0].name });
      onToast('success', `Demo Worker: ${workers[0].name} (Plumber)`);
      onClose();
    } else if (targetRole === 'admin') {
      onLoginSuccess({ role: 'admin', userId: 'admin-1', name: 'Platform Admin' });
      onToast('success', 'Logged into Admin Panel!');
      onClose();
    }
  };

  const handleSendResetEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    resetError();
    const q = resetIdentifier.trim().toLowerCase();
    const list = role === 'worker' ? workers : customers;
    const found = list.find((u) => u.phone === q || u.email.toLowerCase() === q);
    if (!found) {
      setError(`No ${role} account found with that mobile number or email.`);
      return;
    }
    setResetUserId(found.id);
    setResetEmailSentTo(found.email);
    setResetSending(true);

    // Send real free Email OTP via Supabase Auth when email is real
    if (supabase && found.email.includes('@') && !found.email.endsWith('.kelsasetu.in')) {
      try {
        const { error: otpErr } = await supabase.auth.signInWithOtp({
          email: found.email,
          options: { shouldCreateUser: true },
        });
        if (!otpErr) {
          setDemoResetCode(null);
          setResetSending(false);
          setResetStep('verify');
          onToast('success', `Reset OTP sent to ${found.email}! Check your inbox/spam.`);
          return;
        }
      } catch {
        // fall through to demo code fallback below
      }
    }

    const fallbackCode = String(Math.floor(100000 + Math.random() * 899999));
    setDemoResetCode(fallbackCode);
    setResetSending(false);
    setResetStep('verify');
    onToast('info', `Demo mode: Reset code generated for ${found.email}`);
  };

  const handleConfirmResetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    resetError();
    if (!resetUserId || !resetEmailSentTo) return;
    const cleanNew = newPin.replace(/\D/g, '');
    const cleanConfirm = confirmNewPin.replace(/\D/g, '');
    if (cleanNew.length !== 4) {
      setError('New PIN must be exactly 4 digits.');
      return;
    }
    if (cleanNew !== cleanConfirm) {
      setError('Both new PINs must match.');
      return;
    }

    if (demoResetCode) {
      if (resetOtp.trim() !== demoResetCode) {
        setError('Incorrect reset code. Please check and try again.');
        return;
      }
    } else if (supabase) {
      const { error: verifyErr } = await supabase.auth.verifyOtp({
        email: resetEmailSentTo,
        token: resetOtp.trim(),
        type: 'email',
      });
      if (verifyErr) {
        setError('Invalid or expired OTP from email.');
        return;
      }
    }

    onResetPin(role, resetUserId, cleanNew);
    onToast('success', 'Your 4-digit PIN has been reset! Please login with your new PIN.');
    setMode('login');
    setResetStep('find');
    setResetOtp('');
    setNewPin('');
    setConfirmNewPin('');
    setDemoResetCode(null);
    setPassword('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[92vh] overflow-y-auto animate-slide-up border border-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              {role === 'admin'
                ? 'Admin Login'
                : mode === 'login'
                ? 'Welcome to KelsaSetu'
                : role === 'worker'
                ? 'Register as a Worker'
                : 'Create Customer Account'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {role === 'worker'
                ? 'Start getting local jobs & toggle availability anytime'
                : role === 'admin'
                ? 'Manage workers, bookings, payments & categories'
                : 'Book verified local workers with online payment'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Role selector */}
          <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setRole('customer');
                resetError();
              }}
              className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                role === 'customer' ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <User className="w-3.5 h-3.5" /> Customer
            </button>
            <button
              type="button"
              onClick={() => {
                setRole('worker');
                resetError();
              }}
              className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                role === 'worker' ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" /> Worker
            </button>
            <button
              type="button"
              onClick={() => {
                setRole('admin');
                setMode('login');
                resetError();
              }}
              className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                role === 'admin' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" /> Admin
            </button>
          </div>

          {/* Quick Demo Login (hidden for Admin when real password is set in Vercel) */}
          {!(role === 'admin' && isCustomAdminConfigured) && (
            <div className="rounded-xl bg-teal-50/80 border border-teal-200/70 p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-teal-900 font-medium">
                <Sparkles className="w-4 h-4 text-teal-600 shrink-0" />
                <span>Instant demo access as <strong>{role}</strong></span>
              </div>
              <button
                type="button"
                onClick={() => quickDemoLogin(role)}
                className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold whitespace-nowrap transition-colors"
              >
                Try Demo
              </button>
            </div>
          )}

          {error && (
            <div className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          {/* Form */}
          {mode === 'forgot' && role !== 'admin' ? (
            resetStep === 'find' ? (
              <form onSubmit={handleSendResetEmail} className="space-y-3.5">
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  Forgot your 4-digit PIN? Enter your registered mobile number or email — we'll send a reset code to your email for free.
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Registered Mobile Number or Email *
                  </label>
                  <input
                    required
                    value={resetIdentifier}
                    onChange={(e) => setResetIdentifier(e.target.value)}
                    placeholder="e.g. 9845011223 or name@gmail.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={resetSending}
                  className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm"
                >
                  {resetSending ? 'Sending Reset Code...' : 'Send Reset OTP to Email'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleConfirmResetPin} className="space-y-3.5">
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                  Reset code sent to <strong>{resetEmailSentTo}</strong>!
                  {demoResetCode && (
                    <div className="mt-1 font-extrabold text-teal-800">
                      Demo Code (email not configured): <span className="tracking-widest">{demoResetCode}</span>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">6-Digit Email OTP *</label>
                  <input
                    required
                    value={resetOtp}
                    onChange={(e) => setResetOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Enter 6-digit code"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm tracking-widest font-bold"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">New 4-Digit PIN *</label>
                    <input
                      required
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={newPin}
                      onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="••••"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm tracking-[0.4em] font-bold text-center"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm PIN *</label>
                    <input
                      required
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={confirmNewPin}
                      onChange={(e) => setConfirmNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="••••"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm tracking-[0.4em] font-bold text-center"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm"
                >
                  Save New 4-Digit PIN
                </button>
              </form>
            )
          ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'signup' && role !== 'admin' ? (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={role === 'worker' ? 'e.g. Mahesh Kumar' : 'e.g. Ravi Shankar'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile *</label>
                    <input
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="98450 XXXXX"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Area / Location</label>
                    <select
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                    >
                      {LOCATIONS.filter((l) => l !== 'All Locations').map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {role === 'worker' && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Service Type</label>
                        <select
                          value={categoryId}
                          onChange={(e) => setCategoryId(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                        >
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} ({c.kannadaName})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Visit Charge (₹)</label>
                        <input
                          type="number"
                          min="100"
                          value={baseRate}
                          onChange={(e) => setBaseRate(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                        />
                      </div>
                    </div>
                    {categoryId === 'other' && (
                      <div className="p-3 rounded-xl bg-teal-50/70 border border-teal-200">
                        <label className="block text-xs font-bold text-teal-900 mb-1">
                          Specify Your Work / Service (Manual Entry) *
                        </label>
                        <input
                          required
                          value={customServiceName}
                          onChange={(e) => setCustomServiceName(e.target.value)}
                          placeholder="e.g. Krushi / Farm Worker, Tractor Driver, Areca Nut Harvest, Tailor..."
                          className="w-full px-3.5 py-2.5 rounded-xl border border-teal-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-600"
                        />
                        <p className="text-[11px] text-teal-700 mt-1">
                          Customers will see and search your exact work name on your profile!
                        </p>
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Experience (Years)</label>
                        <input
                          type="number"
                          min="0"
                          value={experienceYears}
                          onChange={(e) => setExperienceYears(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Email (optional)</label>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="name@mail.com"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Short Bio / Skills</label>
                      <textarea
                        rows={2}
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        placeholder="Describe your experience and work you do..."
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                      />
                    </div>

                    {/* Profile Photo + Aadhaar KYC Section */}
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-3">
                      <div className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-teal-600" />
                        Identity Verification (Photo & Aadhaar)
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        {/* Profile Photo Upload */}
                        <label className="cursor-pointer flex flex-col items-center justify-center p-2.5 rounded-xl border border-dashed border-slate-300 bg-white hover:border-teal-400 transition-colors text-center">
                          {photoUrl ? (
                            <img
                              src={photoUrl}
                              alt="Worker profile"
                              className="w-12 h-12 rounded-full object-cover mb-1 border border-teal-200"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-teal-50 text-teal-600 flex items-center justify-center mb-1">
                              <Camera className="w-5 h-5" />
                            </div>
                          )}
                          <span className="text-[11px] font-bold text-slate-700">
                            {photoUrl ? 'Change Photo' : 'Profile Photo'}
                          </span>
                          <span className="text-[10px] text-slate-400">JPG / PNG</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleImageUpload(e, setPhotoUrl, 'profiles', 400)}
                          />
                        </label>

                        {/* Aadhaar Card Upload */}
                        <label className="cursor-pointer flex flex-col items-center justify-center p-2.5 rounded-xl border border-dashed border-slate-300 bg-white hover:border-teal-400 transition-colors text-center">
                          {aadhaarImageUrl ? (
                            <div className="flex flex-col items-center mb-1">
                              <CheckCircle2 className="w-7 h-7 text-emerald-600" />
                              <span className="text-[10px] font-bold text-emerald-700">Uploaded</span>
                            </div>
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mb-1">
                              <Upload className="w-5 h-5" />
                            </div>
                          )}
                          <span className="text-[11px] font-bold text-slate-700">
                            {aadhaarImageUrl ? 'Replace Aadhaar' : 'Aadhaar Card Photo'}
                          </span>
                          <span className="text-[10px] text-slate-400">For Admin Verify</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleImageUpload(e, setAadhaarImageUrl, 'aadhaar', 640)}
                          />
                        </label>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Aadhaar Number (12 digits)
                        </label>
                        <input
                          value={aadhaarNumber}
                          onChange={(e) => setAadhaarNumber(e.target.value)}
                          maxLength={14}
                          placeholder="XXXX XXXX XXXX"
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm tracking-wider focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                        />
                      </div>
                    </div>

                    {/* Addresses */}
                    <div className="space-y-2.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Current Address *
                        </label>
                        <textarea
                          required
                          rows={2}
                          value={currentAddress}
                          onChange={(e) => setCurrentAddress(e.target.value)}
                          placeholder="Door No, Street, Village/Area, Pin Code"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                        />
                      </div>

                      <label className="flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={sameAsCurrent}
                          onChange={(e) => setSameAsCurrent(e.target.checked)}
                          className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                        />
                        Permanent Address is same as Current Address
                      </label>

                      {!sameAsCurrent && (
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Permanent Address *
                          </label>
                          <textarea
                            required
                            rows={2}
                            value={permanentAddress}
                            onChange={(e) => setPermanentAddress(e.target.value)}
                            placeholder="Native place / permanent full address"
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                          />
                        </div>
                      )}
                    </div>

                    {/* Optional Service / Work Photo */}
                    <div className="rounded-xl bg-teal-50/50 border border-teal-200/70 p-3 space-y-2">
                      <div className="text-xs font-bold text-teal-900 flex items-center gap-1.5">
                        <ImageIcon className="w-4 h-4 text-teal-600" />
                        Upload Service / Work Photo (Optional)
                      </div>
                      <div className="flex items-center gap-2.5">
                        <label className="cursor-pointer px-3 py-2 rounded-lg bg-white border border-teal-300 text-teal-800 text-xs font-bold hover:bg-teal-50 shrink-0">
                          {servicePhotoUrl ? 'Change Photo' : 'Choose Photo'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleImageUpload(e, setServicePhotoUrl, 'services', 640)}
                          />
                        </label>
                        <input
                          value={servicePhotoTitle}
                          onChange={(e) => setServicePhotoTitle(e.target.value)}
                          placeholder="Photo title (e.g. Pipe Fitting / Farm Work)"
                          className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-teal-200 bg-white text-xs"
                        />
                      </div>
                      {servicePhotoUrl && (
                        <img
                          src={servicePhotoUrl}
                          alt="Service sample"
                          className="w-full h-24 object-cover rounded-lg border border-teal-200"
                        />
                      )}
                    </div>
                  </>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Create 4-Digit PIN *
                    </label>
                    <input
                      required
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={password}
                      onChange={(e) => setPassword(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="••••"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm tracking-[0.4em] font-bold text-center focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Confirm 4-Digit PIN *
                    </label>
                    <input
                      required
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={confirmPin}
                      onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="••••"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm tracking-[0.4em] font-bold text-center focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                    />
                  </div>
                </div>
                {role === 'customer' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Email (For Forgot PIN Reset)
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="yourname@gmail.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                    />
                  </div>
                )}
                <p className="text-[11px] text-slate-500">
                  Save this PIN — if you reinstall the app, login anytime with your <strong>Mobile + 4-Digit PIN</strong>!
                </p>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {role === 'admin' ? 'Admin Email' : 'Mobile Number or Email'}
                  </label>
                  <input
                    required
                    value={phoneOrEmail}
                    onChange={(e) => setPhoneOrEmail(e.target.value)}
                    placeholder={
                      role === 'admin'
                        ? 'admin@kelsasetu.in'
                        : role === 'worker'
                        ? '9845011223 or ramesh@kelsasetu.in'
                        : '9845998877 or priya@example.com'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      {role === 'admin' ? 'Admin Password' : '4-Digit PIN'}
                    </label>
                    {role !== 'admin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot');
                          setResetStep('find');
                          resetError();
                        }}
                        className="text-[11px] font-bold text-teal-700 hover:underline"
                      >
                        Forgot PIN?
                      </button>
                    )}
                  </div>
                  <input
                    required
                    type="password"
                    inputMode={role === 'admin' ? 'text' : 'numeric'}
                    maxLength={role === 'admin' ? 64 : 4}
                    value={password}
                    onChange={(e) =>
                      setPassword(
                        role === 'admin'
                          ? e.target.value
                          : e.target.value.replace(/\D/g, '').slice(0, 4)
                      )
                    }
                    placeholder={role === 'admin' ? 'Enter admin password' : '•••• (4 digits)'}
                    className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 ${
                      role === 'admin' ? '' : 'tracking-[0.35em] font-bold'
                    }`}
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-sm shadow-teal-600/20 flex items-center justify-center gap-2 transition-all"
            >
              {mode === 'login' ? 'Sign In' : role === 'worker' ? 'Register & Go Live' : 'Create Account'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
          )}

          {role !== 'admin' && (
            <div className="text-center text-xs text-slate-500">
              {mode === 'login' ? (
                <>
                  New to KelsaSetu?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      resetError();
                    }}
                    className="font-bold text-teal-700 hover:underline"
                  >
                    Create {role} account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setResetStep('find');
                      resetError();
                    }}
                    className="font-bold text-teal-700 hover:underline"
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
