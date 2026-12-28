import React, { useMemo, useState } from 'react';
import {
  Search,
  MapPin,
  Star,
  BadgeCheck,
  Briefcase,
  LocateFixed,
  Filter,
  ArrowRight,
  Clock,
  Shield,
  CreditCard,
  Users,
} from 'lucide-react';
import type { Category, Worker } from '../types';
import { LOCATIONS } from '../data/seed';
import { formatCurrency } from '../data/store';
import { CategoryIcon } from './CategoryIcon';
import { TRANSLATIONS, type Language } from '../i18n';
import { getDistanceKm, LOCALITY_COORDS, type Coordinates } from '../utils/geo';

interface MarketplaceViewProps {
  categories: Category[];
  workers: Worker[];
  lang: Language;
  onSelectWorker: (worker: Worker) => void;
  onBookWorker: (worker: Worker) => void;
  onJoinAsWorker: () => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const MarketplaceView: React.FC<MarketplaceViewProps> = ({
  categories,
  workers,
  lang,
  onSelectWorker,
  onBookWorker,
  onJoinAsWorker,
  onToast,
}) => {
  const t = TRANSLATIONS[lang];
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedLocation, setSelectedLocation] = useState<string>('All Locations');
  const [activeOnly, setActiveOnly] = useState<boolean>(false);
  const [verifiedOnly, setVerifiedOnly] = useState<boolean>(false);
  const [locating, setLocating] = useState(false);
  const [userCoords, setUserCoords] = useState<Coordinates | null>(null);

  const activeCategories = useMemo(() => categories.filter((c) => c.active), [categories]);

  const liveWorkers = useMemo(
    () => workers.filter((w) => !w.isSuspended && w.isActive),
    [workers]
  );

  const filteredWorkers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return workers
      .filter((w) => !w.isSuspended)
      .filter((w) => (selectedCategory === 'all' ? true : w.categoryId === selectedCategory))
      .filter((w) => (selectedLocation === 'All Locations' ? true : w.location === selectedLocation))
      .filter((w) => (activeOnly ? w.isActive : true))
      .filter((w) => (verifiedOnly ? w.isVerified : true))
      .filter((w) => {
        if (!q) return true;
        const cat = categories.find((c) => c.id === w.categoryId);
        return (
          w.name.toLowerCase().includes(q) ||
          w.location.toLowerCase().includes(q) ||
          w.city.toLowerCase().includes(q) ||
          w.bio.toLowerCase().includes(q) ||
          w.customServiceName?.toLowerCase().includes(q) ||
          w.skills.some((s) => s.toLowerCase().includes(q)) ||
          cat?.name.toLowerCase().includes(q) ||
          cat?.kannadaName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
        if (a.isVerified !== b.isVerified) return a.isVerified ? -1 : 1;
        return b.rating - a.rating;
      });
  }, [workers, categories, searchQuery, selectedCategory, selectedLocation, activeOnly, verifiedOnly]);

  const handleUseMyLocation = () => {
    setLocating(true);
    if (!navigator.geolocation) {
      setTimeout(() => {
        setSelectedLocation('Indiranagar');
        setLocating(false);
        onToast('info', 'Showing nearby workers in Indiranagar, Bengaluru.');
      }, 600);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSelectedLocation('All Locations');
        setLocating(false);
        onToast('success', 'Live GPS detected! Showing distance to each worker.');
      },
      () => {
        setUserCoords(LOCALITY_COORDS.Indiranagar);
        setSelectedLocation('Koramangala');
        setLocating(false);
        onToast('info', 'GPS unavailable — showing top workers near Koramangala.');
      },
      { timeout: 3500 }
    );
  };

  return (
    <div className="space-y-10 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(20,184,166,0.22),transparent_48%),radial-gradient(circle_at_bottom_left,rgba(16,185,129,0.18),transparent_45%)]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 text-xs font-semibold mb-5">
              <span className="relative w-2 h-2 rounded-full bg-emerald-400 live-dot" />
              {liveWorkers.length} skilled workers active right now near you
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12]">
              {t.heroTitle} <span className="text-teal-300">{t.heroTitleHighlight}</span>.
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
              {t.heroSubtitle}
            </p>
          </div>

          {/* Search Bar Card */}
          <div className="mt-8 bg-white rounded-2xl p-2.5 sm:p-3 shadow-2xl shadow-slate-950/30 max-w-4xl">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
              <div className="md:col-span-5 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-full pl-10 pr-3 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                />
              </div>

              <div className="md:col-span-4 relative flex items-center gap-1.5">
                <div className="relative flex-1">
                  <MapPin className="w-4 h-4 text-teal-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={selectedLocation}
                    onChange={(e) => setSelectedLocation(e.target.value)}
                    className="w-full pl-9 pr-3 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                  >
                    {LOCATIONS.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={handleUseMyLocation}
                  disabled={locating}
                  title="Detect my location"
                  className="p-3 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 transition-colors shrink-0"
                >
                  <LocateFixed className={`w-4 h-4 ${locating ? 'animate-spin' : ''}`} />
                </button>
              </div>

              <div className="md:col-span-3">
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('workers-directory');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="w-full h-full py-3 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 transition-all shadow-md"
                >
                  {t.searchWorkers}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Trust Pills */}
          <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2.5 text-xs sm:text-sm text-slate-300 font-medium">
            <div className="flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-teal-400" /> Admin-Verified Profiles
            </div>
            <div className="flex items-center gap-1.5">
              <CreditCard className="w-4 h-4 text-teal-400" /> Easy Online UPI / Card Payment
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-teal-400" /> Live Active / Offline Status
            </div>
            <div className="flex items-center gap-1.5">
              <Users className="w-4 h-4 text-teal-400" /> Direct Local Worker Hiring
            </div>
          </div>
        </div>
      </section>

      {/* Categories Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              {t.browseByService}
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              {t.browseSub}
            </p>
          </div>
          {selectedCategory !== 'all' && (
            <button
              onClick={() => setSelectedCategory('all')}
              className="text-xs font-bold text-teal-700 hover:underline"
            >
              {t.showAllServices}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {activeCategories.map((cat) => {
            const count = workers.filter(
              (w) => !w.isSuspended && w.categoryId === cat.id && w.isActive
            ).length;
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(isSelected ? 'all' : cat.id)}
                className={`group p-3.5 rounded-2xl border text-left transition-all ${
                  isSelected
                    ? 'bg-teal-600 border-teal-600 text-white shadow-lg shadow-teal-600/20 -translate-y-0.5'
                    : 'bg-white border-slate-200 hover:border-teal-300 hover:shadow-md text-slate-800'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center mb-2.5 transition-colors ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : 'bg-teal-50 text-teal-700 group-hover:bg-teal-100'
                  }`}
                >
                  <CategoryIcon icon={cat.icon} className="w-5 h-5" />
                </div>
                <div className="font-bold text-sm leading-tight truncate">{cat.name}</div>
                <div
                  className={`text-[11px] mt-0.5 truncate ${
                    isSelected ? 'text-teal-100' : 'text-slate-500'
                  }`}
                >
                  {count} active · {formatCurrency(cat.baseRate)}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Workers Directory */}
      <section id="workers-directory" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              {selectedCategory === 'all'
                ? 'Available Workers Near You'
                : `${categories.find((c) => c.id === selectedCategory)?.name || ''} Specialists`}
            </h2>
            <p className="text-sm text-slate-500">
              Showing {filteredWorkers.length} worker{filteredWorkers.length === 1 ? '' : 's'}
              {selectedLocation !== 'All Locations' ? ` in ${selectedLocation}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 flex items-center gap-1 mr-1">
              <Filter className="w-3.5 h-3.5" /> Filter:
            </span>
            <button
              onClick={() => setActiveOnly(!activeOnly)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all flex items-center gap-1.5 ${
                activeOnly
                  ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-emerald-300'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${activeOnly ? 'bg-white' : 'bg-emerald-500'}`}
              />
              Active Now Only
            </button>
            <button
              onClick={() => setVerifiedOnly(!verifiedOnly)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all flex items-center gap-1.5 ${
                verifiedOnly
                  ? 'bg-teal-600 border-teal-600 text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-teal-300'
              }`}
            >
              <BadgeCheck className="w-3.5 h-3.5" />
              Verified Only
            </button>
          </div>
        </div>

        {filteredWorkers.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-12 text-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <Search className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-800 text-base">No workers match your filters</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              Try changing the location, switching off "Active Now Only", or clearing your search.
            </p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
                setSelectedLocation('All Locations');
                setActiveOnly(false);
                setVerifiedOnly(false);
              }}
              className="mt-4 px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-bold hover:bg-teal-700"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredWorkers.map((worker) => {
              const cat = categories.find((c) => c.id === worker.categoryId);
              const workerCoords =
                worker.lat && worker.lng
                  ? { lat: worker.lat, lng: worker.lng }
                  : LOCALITY_COORDS[worker.location];
              const refCoords =
                userCoords ||
                (selectedLocation !== 'All Locations' ? LOCALITY_COORDS[selectedLocation] : null);
              const distanceKm =
                refCoords && workerCoords ? getDistanceKm(refCoords, workerCoords) : null;
              return (
                <div
                  key={worker.id}
                  className={`bg-white rounded-2xl border transition-all flex flex-col overflow-hidden hover:shadow-xl hover:shadow-slate-200/60 hover:-translate-y-0.5 ${
                    worker.isActive ? 'border-slate-200' : 'border-slate-200/70 opacity-90'
                  }`}
                >
                  <div className="p-5 flex-1 flex flex-col gap-4">
                    {/* Top row */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`relative w-13 h-13 rounded-2xl bg-gradient-to-br ${worker.avatarBg} text-white flex items-center justify-center font-extrabold text-lg shrink-0 shadow-sm`}
                        >
                          {worker.photoUrl ? (
                            <img
                              src={worker.photoUrl}
                              alt={worker.name}
                              className="w-full h-full object-cover rounded-2xl"
                            />
                          ) : (
                            worker.name
                              .split(' ')
                              .map((n) => n[0])
                              .slice(0, 2)
                              .join('')
                          )}
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${
                              worker.isActive ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h3 className="font-bold text-slate-900 truncate text-base">
                              {worker.name}
                            </h3>
                            {worker.isVerified && (
                              <span title="Verified by Admin">
                                <BadgeCheck className="w-4 h-4 text-teal-600 shrink-0" />
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-semibold text-teal-700 mt-0.5">
                            {worker.customServiceName || cat?.name || 'Service'} · {worker.experienceYears} yrs exp
                          </div>
                        </div>
                      </div>

                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 flex items-center gap-1.5 ${
                          worker.isActive
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border border-slate-200'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            worker.isActive ? 'bg-emerald-500' : 'bg-slate-400'
                          }`}
                        />
                        {worker.isActive ? 'Active' : 'Offline'}
                      </span>
                    </div>

                    {/* Bio */}
                    <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">
                      {worker.bio}
                    </p>

                    {/* Meta row */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 font-medium">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {worker.location}
                        {distanceKm !== null && (
                          <span className="ml-1 px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 text-[10px] font-bold">
                            {distanceKm} {t.away}
                          </span>
                        )}
                      </span>
                      <span className="flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        <strong className="text-slate-900">{worker.rating.toFixed(1)}</strong> (
                        {worker.reviewCount})
                      </span>
                      <span className="flex items-center gap-1">
                        <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                        {worker.completedJobs} jobs
                      </span>
                    </div>

                    {/* Skills */}
                    <div className="flex flex-wrap gap-1.5 mt-auto">
                      {worker.skills.slice(0, 3).map((skill) => (
                        <span
                          key={skill}
                          className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                      {worker.portfolio.length > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 text-[11px] font-semibold">
                          {worker.portfolio.length} work sample{worker.portfolio.length > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="px-5 py-3.5 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Starts at
                      </div>
                      <div className="text-base font-extrabold text-slate-900">
                        {formatCurrency(worker.baseRate)}
                        <span className="text-xs font-medium text-slate-500"> / visit</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onSelectWorker(worker)}
                        className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors"
                      >
                        {t.viewProfile}
                      </button>
                      <button
                        onClick={() => onBookWorker(worker)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-sm ${
                          worker.isActive
                            ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/20'
                            : 'bg-slate-800 hover:bg-slate-900 text-white'
                        }`}
                      >
                        {worker.isActive ? t.bookNow : t.schedule}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Worker Callout Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-r from-teal-600 to-emerald-600 text-white p-7 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xl shadow-teal-600/15">
          <div className="max-w-xl">
            <div className="text-xs font-bold uppercase tracking-wider text-teal-100 mb-2">
              For Workers · ಕೆಲಸಗಾರರಿಗೆ
            </div>
            <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Looking for regular local work? List your service for free.
            </h3>
            <p className="mt-2 text-sm sm:text-base text-teal-50/90 leading-relaxed">
              Showcase your completed projects, go <strong>Active</strong> whenever you're free,
              switch <strong>Offline</strong> anytime, and receive online payments directly.
            </p>
          </div>
          <button
            onClick={onJoinAsWorker}
            className="px-6 py-3.5 rounded-xl bg-white text-teal-800 font-extrabold text-sm hover:bg-teal-50 shadow-lg flex items-center gap-2 shrink-0 transition-all"
          >
            Register as Worker — Free
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
};
