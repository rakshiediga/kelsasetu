import React, { useState } from 'react';
import {
  Power,
  BadgeCheck,
  Briefcase,
  IndianRupee,
  Clock,
  Star,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  Play,
  MapPin,
  Phone,
  Calendar,
  Image as ImageIcon,
  Settings,
  Camera,
  Upload,
  LocateFixed,
  Bell,
  MessageCircle,
} from 'lucide-react';
import type { Booking, Category, PortfolioItem, Worker } from '../types';
import { LOCATIONS, PORTFOLIO_GRADIENTS } from '../data/seed';
import { formatCurrency, generateId } from '../data/store';
import { compressImageToDataUrl } from '../utils/image';
import { uploadImageToCloud } from '../data/supabaseSync';
import { requestNotificationPermission } from '../utils/notify';

interface WorkerDashboardViewProps {
  worker: Worker;
  categories: Category[];
  bookings: Booking[];
  onToggleActive: (workerId: string) => void;
  onUpdateWorker: (worker: Worker) => void;
  onUpdateBookingStatus: (bookingId: string, status: Booking['status']) => void;
  onOpenChat: (booking: Booking) => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const WorkerDashboardView: React.FC<WorkerDashboardViewProps> = ({
  worker,
  categories,
  bookings,
  onToggleActive,
  onUpdateWorker,
  onUpdateBookingStatus,
  onOpenChat,
  onToast,
}) => {
  const [tab, setTab] = useState<'jobs' | 'portfolio' | 'profile'>('jobs');

  // Add portfolio form
  const [showAddWork, setShowAddWork] = useState(false);
  const [workTitle, setWorkTitle] = useState('');
  const [workDesc, setWorkDesc] = useState('');
  const [workPrice, setWorkPrice] = useState('');
  const [workPhotoUrl, setWorkPhotoUrl] = useState('');

  // Profile edit form
  const [editCategoryId, setEditCategoryId] = useState(worker.categoryId);
  const [editCustomService, setEditCustomService] = useState(worker.customServiceName || '');
  const [editBio, setEditBio] = useState(worker.bio);
  const [editRate, setEditRate] = useState(String(worker.baseRate));
  const [editLocation, setEditLocation] = useState(worker.location);
  const [editHours, setEditHours] = useState(worker.availabilityHours);
  const [editSkills, setEditSkills] = useState(worker.skills.join(', '));
  const [editPhone, setEditPhone] = useState(worker.phone);
  const [editExp, setEditExp] = useState(String(worker.experienceYears));
  const [editCurrentAddr, setEditCurrentAddr] = useState(worker.currentAddress || '');
  const [editPermanentAddr, setEditPermanentAddr] = useState(worker.permanentAddress || '');
  const [editAadhaarNum, setEditAadhaarNum] = useState(worker.aadhaarNumber || '');
  const [editPhotoUrl, setEditPhotoUrl] = useState(worker.photoUrl || '');
  const [editAadhaarImg, setEditAadhaarImg] = useState(worker.aadhaarImageUrl || '');

  const handleFileUpload = async (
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
        onToast('success', 'Photo uploaded to cloud storage!');
        return;
      }
      const url = await compressImageToDataUrl(file, maxWidth, 0.72);
      setter(url);
      onToast('success', 'Photo uploaded!');
    } catch {
      onToast('error', 'Failed to read image file.');
    }
  };

  const workerBookings = bookings.filter((b) => b.workerId === worker.id);
  const pendingCount = workerBookings.filter((b) => b.status === 'pending').length;
  const earnings = workerBookings
    .filter((b) => b.status === 'completed')
    .reduce((sum, b) => sum + b.baseAmount, 0);

  const category = categories.find((c) => c.id === worker.categoryId);
  const displayTrade = worker.customServiceName || category?.name || 'Service';

  const handleAddPortfolio = (e: React.FormEvent) => {
    e.preventDefault();
    if (!workTitle.trim()) return;
    const item: PortfolioItem = {
      id: generateId('p'),
      title: workTitle.trim(),
      description: workDesc.trim() || 'Completed with quality materials and customer satisfaction.',
      price: Number(workPrice) || worker.baseRate,
      category: displayTrade,
      completedDate: new Date().toISOString().slice(0, 10),
      accentGradient: PORTFOLIO_GRADIENTS[worker.portfolio.length % PORTFOLIO_GRADIENTS.length],
      imageUrl: workPhotoUrl || undefined,
    };
    onUpdateWorker({
      ...worker,
      portfolio: [item, ...worker.portfolio],
    });
    setWorkTitle('');
    setWorkDesc('');
    setWorkPrice('');
    setWorkPhotoUrl('');
    setShowAddWork(false);
    onToast('success', 'Work sample added to your public profile!');
  };

  const handleDeletePortfolio = (itemId: string) => {
    onUpdateWorker({
      ...worker,
      portfolio: worker.portfolio.filter((p) => p.id !== itemId),
    });
    onToast('info', 'Portfolio item removed.');
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateWorker({
      ...worker,
      categoryId: editCategoryId,
      customServiceName:
        editCategoryId === 'other' && editCustomService.trim()
          ? editCustomService.trim()
          : undefined,
      bio: editBio.trim(),
      baseRate: Number(editRate) || worker.baseRate,
      location: editLocation,
      availabilityHours: editHours.trim(),
      phone: editPhone.trim(),
      experienceYears: Number(editExp) || worker.experienceYears,
      currentAddress: editCurrentAddr.trim() || undefined,
      permanentAddress: editPermanentAddr.trim() || undefined,
      aadhaarNumber: editAadhaarNum.replace(/\D/g, '') || undefined,
      photoUrl: editPhotoUrl || undefined,
      aadhaarImageUrl: editAadhaarImg || undefined,
      skills: editSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    onToast('success', 'Profile updated! Customers will see your latest details.');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Status Banner with One-Tap Active / Offline Toggle */}
      <div
        className={`rounded-3xl p-6 sm:p-7 border transition-all flex flex-col md:flex-row md:items-center justify-between gap-6 ${
          worker.isActive
            ? 'bg-gradient-to-r from-emerald-600 to-teal-700 border-emerald-500 text-white shadow-lg shadow-emerald-600/20'
            : 'bg-slate-900 border-slate-800 text-white'
        }`}
      >
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center font-extrabold text-xl shrink-0 overflow-hidden border border-white/25">
            {worker.photoUrl ? (
              <img src={worker.photoUrl} alt={worker.name} className="w-full h-full object-cover" />
            ) : (
              worker.name
                .split(' ')
                .map((n) => n[0])
                .slice(0, 2)
                .join('')
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold">{worker.name}</h1>
              {worker.isVerified ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/20 text-[11px] font-bold">
                  <BadgeCheck className="w-3.5 h-3.5" /> Verified
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/25 text-amber-100 text-[11px] font-bold">
                  Pending Verification
                </span>
              )}
            </div>
            <p className="text-sm text-white/85 mt-0.5">
              {displayTrade} · {worker.location} · {worker.availabilityHours}
            </p>
            <p className="text-xs text-white/75 mt-1 font-medium">
              {worker.isActive
                ? 'You are LIVE right now. Customers nearby can find and book you.'
                : 'You are currently OFFLINE. Switch Active when you are ready to take jobs.'}
            </p>
          </div>
        </div>

        {/* Big Toggle Button + Live GPS + Alerts */}
        <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 shrink-0">
          <button
            onClick={async () => {
              const ok = await requestNotificationPermission();
              if (ok) onToast('success', 'Instant booking alerts enabled!');
              else onToast('info', 'Please allow notifications in browser settings.');
            }}
            className="px-4 py-3.5 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 bg-white/15 hover:bg-white/25 text-white border border-white/25 transition-all cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            Enable Alerts
          </button>

          <button
            onClick={() => {
              if (!navigator.geolocation) {
                onToast('error', 'GPS is not supported on this device.');
                return;
              }
              navigator.geolocation.getCurrentPosition(
                (pos) => {
                  onUpdateWorker({
                    ...worker,
                    lat: pos.coords.latitude,
                    lng: pos.coords.longitude,
                  });
                  onToast('success', 'Live GPS location updated for nearby customers!');
                },
                () => {
                  onToast('error', 'Please allow location permission to broadcast live GPS.');
                }
              );
            }}
            className="px-4 py-3.5 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 bg-white/15 hover:bg-white/25 text-white border border-white/25 transition-all cursor-pointer"
          >
            <LocateFixed className="w-4 h-4" />
            {worker.lat && worker.lng ? 'Update Live GPS' : 'Share Live GPS'}
          </button>

          <button
            onClick={() => onToggleActive(worker.id)}
            className={`px-6 py-3.5 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2.5 shadow-lg transition-all cursor-pointer ${
              worker.isActive
                ? 'bg-white text-emerald-800 hover:bg-emerald-50'
                : 'bg-emerald-500 text-white hover:bg-emerald-400'
            }`}
          >
            <Power className="w-4 h-4" />
            {worker.isActive ? 'ONLINE · Tap to Go Offline' : 'OFFLINE · Tap to Go Active'}
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Earnings (Completed)</span>
            <IndianRupee className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1.5">
            {formatCurrency(earnings)}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Pending Requests</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1.5">{pendingCount}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Completed Jobs</span>
            <Briefcase className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1.5">
            {worker.completedJobs}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Average Rating</span>
            <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1.5">
            {worker.rating.toFixed(1)}
            <span className="text-xs font-medium text-slate-400 ml-1">({worker.reviewCount})</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 bg-slate-200/70 p-1 rounded-xl w-fit">
        {[
          { id: 'jobs' as const, label: `Job Requests (${workerBookings.length})`, icon: Briefcase },
          { id: 'portfolio' as const, label: `My Work & Services (${worker.portfolio.length})`, icon: ImageIcon },
          { id: 'profile' as const, label: 'Profile Settings', icon: Settings },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all ${
                tab === t.id ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Jobs */}
      {tab === 'jobs' && (
        <div className="space-y-4">
          {workerBookings.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
              No job requests yet. Keep your status <strong>Active</strong> so nearby customers can book you!
            </div>
          ) : (
            workerBookings.map((b) => (
              <div
                key={b.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {b.id}
                      </span>
                      <span className="text-xs font-bold capitalize px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                        {b.status.replace('_', ' ')}
                      </span>
                      {b.paymentStatus === 'paid' && (
                        <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                          Paid Online
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900 mt-2">
                      {b.serviceTitle}
                    </h3>
                    <div className="text-xs text-slate-600 mt-1 flex flex-wrap gap-x-4 gap-y-1">
                      <span className="font-semibold text-slate-800">{b.customerName}</span>
                      <span className="flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-slate-400" /> +91 {b.customerPhone}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" /> {b.scheduledDate} ·{' '}
                        {b.scheduledTime}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" /> {b.address}
                      </span>
                    </div>
                    {b.notes && (
                      <p className="text-xs text-slate-500 italic mt-2 bg-slate-50 p-2 rounded-lg">
                        "{b.notes}"
                      </p>
                    )}
                  </div>

                  <div className="text-left sm:text-right shrink-0">
                    <div className="text-[11px] text-slate-500">Your Payout</div>
                    <div className="text-xl font-extrabold text-emerald-700">
                      {formatCurrency(b.baseAmount)}
                    </div>
                  </div>
                </div>

                {/* Action buttons — Review first (locks visibility), then Call/Chat, then Accept/Decline */}
                <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  {b.status === 'pending' && (
                    <>
                      <span className="mr-auto text-[11px] text-slate-500 font-medium">
                        Tap Review to lock this job exclusively for you
                      </span>
                      <button
                        onClick={() => onUpdateBookingStatus(b.id, 'cancelled')}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 flex items-center gap-1.5"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Skip
                      </button>
                      <button
                        onClick={() => onUpdateBookingStatus(b.id, 'in_review')}
                        className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 flex items-center gap-1.5 shadow-sm"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> Review Request
                      </button>
                    </>
                  )}

                  {b.status === 'in_review' && (
                    <>
                      <div className="mr-auto flex flex-wrap items-center gap-2">
                        <a
                          href={`tel:+91${b.customerPhone.replace(/\D/g, '')}`}
                          className="px-3.5 py-2 rounded-xl text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 flex items-center gap-1.5"
                        >
                          <Phone className="w-3.5 h-3.5" /> Call Customer
                        </a>
                        <button
                          onClick={() => onOpenChat(b)}
                          className="px-3.5 py-2 rounded-xl text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 flex items-center gap-1.5"
                        >
                          <MessageCircle className="w-3.5 h-3.5" /> Private Chat / Photo
                        </button>
                      </div>
                      <button
                        onClick={() => onUpdateBookingStatus(b.id, 'cancelled')}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 flex items-center gap-1.5"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Decline
                      </button>
                      <button
                        onClick={() => onUpdateBookingStatus(b.id, 'accepted')}
                        className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 flex items-center gap-1.5 shadow-sm"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Accept Job
                      </button>
                    </>
                  )}

                  {(b.status === 'accepted' || b.status === 'in_progress' || b.status === 'completed') && (
                    <button
                      onClick={() => onOpenChat(b)}
                      className="mr-auto px-3.5 py-2 rounded-xl text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 flex items-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> Private Chat
                    </button>
                  )}
                  {b.status === 'accepted' && (
                    <button
                      onClick={() => onUpdateBookingStatus(b.id, 'in_progress')}
                      className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 flex items-center gap-1.5"
                    >
                      <Play className="w-3.5 h-3.5" /> Start Work
                    </button>
                  )}
                  {(b.status === 'accepted' || b.status === 'in_progress') && (
                    <button
                      onClick={() => onUpdateBookingStatus(b.id, 'completed')}
                      className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Mark Completed
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 2: Portfolio / Completed Services */}
      {tab === 'portfolio' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-600">
              Showcase your completed projects and fixed-price services on your public profile.
            </p>
            <button
              onClick={() => setShowAddWork(!showAddWork)}
              className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4" /> Add Work Sample
            </button>
          </div>

          {showAddWork && (
            <form
              onSubmit={handleAddPortfolio}
              className="bg-white rounded-2xl border border-teal-200 p-5 space-y-3 shadow-sm"
            >
              <h3 className="text-sm font-extrabold text-slate-900">Add New Completed Service / Project</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Project / Service Title *</label>
                  <input
                    required
                    value={workTitle}
                    onChange={(e) => setWorkTitle(e.target.value)}
                    placeholder="e.g. Complete Modular Kitchen Fitting"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Price (₹) *</label>
                  <input
                    required
                    type="number"
                    min="50"
                    value={workPrice}
                    onChange={(e) => setWorkPrice(e.target.value)}
                    placeholder="2500"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={workDesc}
                  onChange={(e) => setWorkDesc(e.target.value)}
                  placeholder="Materials used, scope of work, time taken..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold hover:bg-teal-100">
                  <Camera className="w-4 h-4" />
                  {workPhotoUrl ? 'Change Service Photo' : 'Upload Service Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e, setWorkPhotoUrl, 'services', 640)}
                  />
                </label>
                {workPhotoUrl && (
                  <img
                    src={workPhotoUrl}
                    alt="Service preview"
                    className="h-14 w-20 object-cover rounded-lg border border-slate-200"
                  />
                )}
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddWork(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-teal-600 text-white hover:bg-teal-700"
                >
                  Publish to Profile
                </button>
              </div>
            </form>
          )}

          {worker.portfolio.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
              No projects uploaded yet. Adding your past work helps you get 3x more bookings!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {worker.portfolio.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs flex flex-col"
                >
                  {item.imageUrl ? (
                    <div className="relative h-36 bg-slate-100">
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/55 text-white text-[10px] font-bold">
                        {item.category}
                      </span>
                      <button
                        onClick={() => handleDeletePortfolio(item.id)}
                        className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/50 text-white hover:bg-rose-600 transition-colors"
                        title="Remove"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/60 text-white text-sm font-extrabold">
                        {formatCurrency(item.price)}
                      </span>
                    </div>
                  ) : (
                    <div
                      className={`h-24 bg-gradient-to-br ${item.accentGradient} p-4 flex flex-col justify-between text-white`}
                    >
                      <div className="flex justify-between items-start">
                        <span className="px-2 py-0.5 rounded bg-black/25 text-[10px] font-bold">
                          {item.category}
                        </span>
                        <button
                          onClick={() => handleDeletePortfolio(item.id)}
                          className="p-1.5 rounded-lg bg-black/20 hover:bg-rose-600 transition-colors"
                          title="Remove"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="text-lg font-extrabold">{formatCurrency(item.price)}</div>
                    </div>
                  )}
                  <div className="p-4 flex-1">
                    <h4 className="font-bold text-slate-900 text-sm">{item.title}</h4>
                    <p className="text-xs text-slate-500 mt-1">{item.description}</p>
                    <div className="text-[10px] text-slate-400 mt-3">{item.completedDate}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Profile Settings */}
      {tab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white rounded-2xl border border-slate-200 p-6 max-w-2xl space-y-4 shadow-xs"
        >
          <h3 className="text-base font-extrabold text-slate-900">Update Profile & Availability</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Service Category</label>
              <select
                value={editCategoryId}
                onChange={(e) => setEditCategoryId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.kannadaName})
                  </option>
                ))}
              </select>
            </div>
            {editCategoryId === 'other' && (
              <div>
                <label className="block text-xs font-semibold text-teal-800 mb-1">
                  Custom Work / Service Name
                </label>
                <input
                  value={editCustomService}
                  onChange={(e) => setEditCustomService(e.target.value)}
                  placeholder="e.g. Krushi / Farm Worker, Tractor Driver..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-teal-300 bg-teal-50/40 text-sm"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Service Area</label>
              <select
                value={editLocation}
                onChange={(e) => setEditLocation(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {LOCATIONS.filter((l) => l !== 'All Locations').map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Base Visit Rate (₹)</label>
              <input
                type="number"
                value={editRate}
                onChange={(e) => setEditRate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
              <input
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Working Hours</label>
              <input
                value={editHours}
                onChange={(e) => setEditHours(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Experience (Years)</label>
              <input
                type="number"
                min="0"
                value={editExp}
                onChange={(e) => setEditExp(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Aadhaar Number</label>
              <input
                value={editAadhaarNum}
                maxLength={14}
                onChange={(e) => setEditAadhaarNum(e.target.value)}
                placeholder="12-digit Aadhaar number"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm tracking-wider"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="cursor-pointer flex items-center gap-3 p-3 rounded-xl border border-dashed border-slate-300 hover:border-teal-400 bg-slate-50">
              {editPhotoUrl ? (
                <img src={editPhotoUrl} alt="Profile" className="w-11 h-11 rounded-full object-cover" />
              ) : (
                <div className="w-11 h-11 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center">
                  <Camera className="w-5 h-5" />
                </div>
              )}
              <div className="text-xs">
                <div className="font-bold text-slate-800">
                  {editPhotoUrl ? 'Change Profile Photo' : 'Upload Profile Photo'}
                </div>
                <div className="text-slate-500">Shown to customers</div>
              </div>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFileUpload(e, setEditPhotoUrl, 'profiles', 400)}
              />
            </label>

            <label className="cursor-pointer flex items-center gap-3 p-3 rounded-xl border border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50">
              <div className="w-11 h-11 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                {editAadhaarImg ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <Upload className="w-5 h-5" />}
              </div>
              <div className="text-xs">
                <div className="font-bold text-slate-800">
                  {editAadhaarImg ? 'Replace Aadhaar Card' : 'Upload Aadhaar Card'}
                </div>
                <div className="text-slate-500">
                  {editAadhaarImg ? 'Document uploaded' : 'Required for Admin Verify'}
                </div>
              </div>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFileUpload(e, setEditAadhaarImg, 'aadhaar', 640)}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Current Address</label>
              <textarea
                rows={2}
                value={editCurrentAddr}
                onChange={(e) => setEditCurrentAddr(e.target.value)}
                placeholder="Your current residential address"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Permanent Address</label>
              <textarea
                rows={2}
                value={editPermanentAddr}
                onChange={(e) => setEditPermanentAddr(e.target.value)}
                placeholder="Native / permanent full address"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Skills (comma separated)
            </label>
            <input
              value={editSkills}
              onChange={(e) => setEditSkills(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">About / Bio</label>
            <textarea
              rows={3}
              value={editBio}
              onChange={(e) => setEditBio(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold"
          >
            Save Changes
          </button>
        </form>
      )}
    </div>
  );
};
