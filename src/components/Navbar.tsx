import React, { useState } from 'react';
import {
  Search,
  Briefcase,
  ShieldCheck,
  CalendarCheck,
  LogOut,
  User,
  Menu,
  X,
  Wrench,
  Languages,
} from 'lucide-react';
import type { Session, UserRole } from '../types';
import { TRANSLATIONS, type Language } from '../i18n';

export type ActiveView = 'marketplace' | 'customer-bookings' | 'worker-dashboard' | 'admin-panel';

interface NavbarProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  session: Session | null;
  activeWorkersCount: number;
  lang: Language;
  onToggleLang: () => void;
  onOpenAuth: (defaultRole?: UserRole, defaultMode?: 'login' | 'signup') => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeView,
  onNavigate,
  session,
  activeWorkersCount,
  lang,
  onToggleLang,
  onOpenAuth,
  onLogout,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = TRANSLATIONS[lang];

  const navClick = (view: ActiveView) => {
    onNavigate(view);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <button
          onClick={() => navClick('marketplace')}
          className="flex items-center gap-2.5 text-left group shrink-0"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-white shadow-sm shadow-teal-600/20 group-hover:scale-105 transition-transform">
            <Wrench className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <div className="font-extrabold text-slate-900 tracking-tight text-base flex items-center gap-1.5">
              KelsaSetu
              <span className="hidden sm:inline-block text-[11px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                {activeWorkersCount} Live
              </span>
            </div>
            <div className="text-[11px] font-medium text-teal-700">ಕೆಲಸಸೇತು · Local Workers</div>
          </div>
        </button>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1">
          <button
            onClick={() => navClick('marketplace')}
            className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${
              activeView === 'marketplace'
                ? 'bg-teal-50 text-teal-700'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Search className="w-4 h-4" />
            {t.findWorkers}
          </button>

          <button
            onClick={() => navClick('customer-bookings')}
            className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${
              activeView === 'customer-bookings'
                ? 'bg-teal-50 text-teal-700'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <CalendarCheck className="w-4 h-4" />
            {t.myBookings}
          </button>

          <button
            onClick={() => {
              if (session?.role === 'worker') {
                navClick('worker-dashboard');
              } else {
                onOpenAuth('worker', 'login');
              }
            }}
            className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${
              activeView === 'worker-dashboard'
                ? 'bg-teal-50 text-teal-700'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            {t.workerPortal}
          </button>

          <button
            onClick={() => {
              if (session?.role === 'admin') {
                navClick('admin-panel');
              } else {
                onOpenAuth('admin', 'login');
              }
            }}
            className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${
              activeView === 'admin-panel'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            {t.admin}
          </button>
        </nav>

        {/* Auth Actions */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          <button
            onClick={onToggleLang}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 flex items-center gap-1 transition-colors"
            title="Switch Language (English / ಕನ್ನಡ)"
          >
            <Languages className="w-3.5 h-3.5 text-teal-600" />
            {lang === 'en' ? 'ಕನ್ನಡ' : 'EN'}
          </button>
          {session ? (
            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200/80">
                <div className="w-6 h-6 rounded-full bg-teal-600 text-white flex items-center justify-center text-xs font-bold">
                  {session.name.charAt(0).toUpperCase()}
                </div>
                <div className="text-xs leading-tight">
                  <div className="font-semibold text-slate-800 max-w-[120px] truncate">{session.name}</div>
                  <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                    {session.role}
                  </div>
                </div>
              </div>
              <button
                onClick={onLogout}
                className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
              <button
                onClick={() => onOpenAuth('customer', 'login')}
                className="px-3.5 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors flex items-center gap-1.5"
              >
                <User className="w-4 h-4" />
                {t.login}
              </button>
              <button
                onClick={() => onOpenAuth('worker', 'signup')}
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-teal-600 text-white hover:bg-teal-700 shadow-sm shadow-teal-600/20 transition-all"
              >
                {t.joinAsWorker}
              </button>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="md:hidden flex items-center gap-1.5">
          <button
            onClick={onToggleLang}
            className="px-2 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-700"
          >
            {lang === 'en' ? 'ಕನ್ನಡ' : 'EN'}
          </button>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1.5 shadow-lg">
          <button
            onClick={() => navClick('marketplace')}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-700 hover:bg-teal-50 hover:text-teal-700 flex items-center gap-2"
          >
            <Search className="w-4 h-4" /> Find Workers
          </button>
          <button
            onClick={() => navClick('customer-bookings')}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-700 hover:bg-teal-50 hover:text-teal-700 flex items-center gap-2"
          >
            <CalendarCheck className="w-4 h-4" /> My Bookings
          </button>
          <button
            onClick={() => {
              setMobileOpen(false);
              if (session?.role === 'worker') navClick('worker-dashboard');
              else onOpenAuth('worker', 'login');
            }}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-700 hover:bg-teal-50 hover:text-teal-700 flex items-center gap-2"
          >
            <Briefcase className="w-4 h-4" /> Worker Portal
          </button>
          <button
            onClick={() => {
              setMobileOpen(false);
              if (session?.role === 'admin') navClick('admin-panel');
              else onOpenAuth('admin', 'login');
            }}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-100 flex items-center gap-2"
          >
            <ShieldCheck className="w-4 h-4" /> Admin Panel
          </button>
          <div className="pt-2 border-t border-slate-100 flex gap-2">
            {session ? (
              <button
                onClick={() => {
                  onLogout();
                  setMobileOpen(false);
                }}
                className="w-full py-2.5 rounded-lg text-sm font-semibold bg-rose-50 text-rose-600 flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" /> Logout ({session.name})
              </button>
            ) : (
              <>
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth('customer', 'login');
                  }}
                  className="flex-1 py-2.5 rounded-lg text-sm font-semibold border border-slate-200 text-slate-700"
                >
                  Login
                </button>
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth('worker', 'signup');
                  }}
                  className="flex-1 py-2.5 rounded-lg text-sm font-semibold bg-teal-600 text-white"
                >
                  Join as Worker
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
