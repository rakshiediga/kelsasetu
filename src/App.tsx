import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Wrench, Search, CalendarCheck } from 'lucide-react';
import type { AppData, Booking, Category, Customer, Session, UserRole, Worker } from './types';
import { generateId, generateTxnId, loadData, loadSession, resetData, saveData, saveSession } from './data/store';
import {
  deleteWorkerFromCloud,
  fetchFromSupabase,
  isSupabaseConfigured,
  syncBookingToCloud,
  syncCategoryToCloud,
  syncCustomerToCloud,
  syncWorkerToCloud,
} from './data/supabaseSync';
import { supabase } from './lib/supabase';
import { showBrowserNotification } from './utils/notify';
import { Navbar, type ActiveView } from './components/Navbar';
import { MarketplaceView } from './components/MarketplaceView';
import { WorkerProfileModal } from './components/WorkerProfileModal';
import { BookingPaymentModal } from './components/BookingPaymentModal';
import { CustomerBookingsView } from './components/CustomerBookingsView';
import { WorkerDashboardView } from './components/WorkerDashboardView';
import { AdminPanelView } from './components/AdminPanelView';
import { AuthModal } from './components/AuthModal';
import { ToastContainer, type ToastMessage } from './components/Toast';
import { InstallAppBanner } from './components/InstallAppBanner';
import { BookingChatModal } from './components/BookingChatModal';
import type { Language } from './i18n';

const VIEW_STORAGE_KEY = 'kelsasetu_active_view';

const VIEW_TO_HASH: Record<ActiveView, string> = {
  marketplace: '',
  'customer-bookings': '#bookings',
  'worker-dashboard': '#worker',
  'admin-panel': '#admin',
};

const HASH_TO_VIEW: Record<string, ActiveView> = {
  '#home': 'marketplace',
  '#marketplace': 'marketplace',
  '#bookings': 'customer-bookings',
  '#worker': 'worker-dashboard',
  '#admin': 'admin-panel',
};

function sanitizeViewForSession(view: ActiveView, session: Session | null): ActiveView {
  if (view === 'admin-panel' && session?.role !== 'admin') return 'marketplace';
  if (view === 'worker-dashboard' && session?.role !== 'worker') return 'marketplace';
  if (view === 'customer-bookings' && session?.role !== 'customer') return 'marketplace';
  return view;
}

function getInitialView(session: Session | null): ActiveView {
  const hash = window.location.hash.toLowerCase();
  // Don't interpret Supabase auth callback hashes as app routes
  if (!hash.includes('access_token=') && HASH_TO_VIEW[hash]) {
    return sanitizeViewForSession(HASH_TO_VIEW[hash], session);
  }
  try {
    const saved = localStorage.getItem(VIEW_STORAGE_KEY) as ActiveView | null;
    if (saved && saved in VIEW_TO_HASH) {
      return sanitizeViewForSession(saved, session);
    }
  } catch {
    // ignore storage read errors
  }
  return 'marketplace';
}

export function App() {
  const [data, setData] = useState<AppData>(() => loadData());
  const [activeView, setActiveView] = useState<ActiveView>(() => getInitialView(loadSession() ?? loadData().session));
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(null);
  const [bookingWorkerId, setBookingWorkerId] = useState<string | null>(null);

  const [authOpen, setAuthOpen] = useState(false);
  const [authRole, setAuthRole] = useState<UserRole>('customer');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [lang, setLang] = useState<Language>('en');
  const [showPinResetModal, setShowPinResetModal] = useState(false);
  const [resetNewPin, setResetNewPin] = useState('');
  const [resetConfirmPin, setResetConfirmPin] = useState('');
  const [resetPinError, setResetPinError] = useState('');
  const [chatBooking, setChatBooking] = useState<Booking | null>(null);
  const chatBookingRef = useRef<Booking | null>(null);
  const seenMsgIdsRef = useRef<Set<string>>(new Set());
  chatBookingRef.current = chatBooking;

  useEffect(() => {
    saveData(data);
  }, [data]);

  // Persist current page across browser refreshes and sync with URL hash
  useEffect(() => {
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, activeView);
    } catch {
      // ignore storage quota errors
    }
    const currentHash = window.location.hash;
    if (currentHash.includes('access_token=')) return;
    const nextHash = VIEW_TO_HASH[activeView];
    if (currentHash !== nextHash) {
      const nextUrl = `${window.location.pathname}${window.location.search}${nextHash}`;
      window.history.replaceState({}, '', nextUrl);
    }
  }, [activeView]);

  // Handle browser Back/Forward navigation across hash routes
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.toLowerCase();
      if (hash.includes('access_token=')) return;
      const mapped = hash === '' ? 'marketplace' : HASH_TO_VIEW[hash];
      if (mapped) {
        setActiveView(sanitizeViewForSession(mapped, data.session));
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [data.session]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    fetchFromSupabase(loadData()).then((remote) => {
      if (active && remote) {
        setData((prev) => ({
          ...prev,
          ...remote,
        }));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const addToast = useCallback((type: ToastMessage['type'], text: string) => {
    setToasts((prev) => [...prev, { id: generateId('t'), type, text }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Realtime live updates + instant booking notifications
  useEffect(() => {
    if (!supabase) return;
    const channel = supabase
      .channel('kelsasetu-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'bookings' },
        (payload: any) => {
          const r = payload.new;
          if (!r || !r.id) return;
          const mapped: Booking = {
            id: r.id,
            customerId: r.customer_id,
            customerName: r.customer_name,
            customerPhone: r.customer_phone,
            workerId: r.worker_id,
            workerName: r.worker_name,
            categoryId: r.category_id,
            serviceTitle: r.service_title,
            address: r.address,
            location: r.location,
            scheduledDate: r.scheduled_date,
            scheduledTime: r.scheduled_time,
            notes: r.notes ?? '',
            baseAmount: r.base_amount,
            platformFee: r.platform_fee,
            totalAmount: r.total_amount,
            paymentMethod: r.payment_method,
            paymentStatus: r.payment_status,
            transactionId: r.transaction_id ?? undefined,
            status: r.status,
            createdAt: r.created_at,
            rated: Boolean(r.rated),
            rating: r.rating ?? undefined,
            reviewComment: r.review_comment ?? undefined,
          };

          setData((prev) => {
            const exists = prev.bookings.some((b) => b.id === mapped.id);
            const nextBookings = exists
              ? prev.bookings.map((b) => (b.id === mapped.id ? mapped : b))
              : [mapped, ...prev.bookings];

            if (!exists && payload.eventType === 'INSERT') {
              if (prev.session?.role === 'worker' && prev.session.userId === mapped.workerId) {
                const msg = `${mapped.customerName} booked "${mapped.serviceTitle}" (${mapped.scheduledDate} · ${mapped.scheduledTime})`;
                showBrowserNotification('🔔 New Job Booking!', msg);
                addToast('success', `New Booking ${mapped.id}: ${mapped.serviceTitle}`);
              } else if (prev.session?.role === 'admin') {
                addToast('info', `New booking ${mapped.id} for ${mapped.workerName}`);
              }
            } else if (exists && payload.eventType === 'UPDATE') {
              if (prev.session?.role === 'customer' && prev.session.userId === mapped.customerId) {
                showBrowserNotification(
                  `Booking ${mapped.id} Update`,
                  `${mapped.workerName} marked your job as ${mapped.status.replace('_', ' ')}`
                );
              }
            }

            return { ...prev, bookings: nextBookings };
          });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'workers' },
        (payload: any) => {
          if (payload.eventType === 'DELETE') {
            const oldId = payload.old?.id;
            if (!oldId) return;
            setData((prev) => ({
              ...prev,
              workers: prev.workers.filter((w) => w.id !== oldId),
              bookings: prev.bookings.filter((b) => b.workerId !== oldId),
            }));
            return;
          }
          const r = payload.new;
          if (!r || !r.id) return;
          const mappedWorker: Worker = {
            id: r.id,
            name: r.name,
            phone: r.phone,
            email: r.email,
            password: r.password,
            categoryId: r.category_id,
            customServiceName: r.custom_service_name ?? undefined,
            location: r.location,
            city: r.city,
            lat: r.lat ?? undefined,
            lng: r.lng ?? undefined,
            currentAddress: r.current_address ?? undefined,
            permanentAddress: r.permanent_address ?? undefined,
            photoUrl: r.photo_url ?? undefined,
            aadhaarNumber: r.aadhaar_number ?? undefined,
            aadhaarImageUrl: r.aadhaar_image_url ?? undefined,
            experienceYears: r.experience_years,
            baseRate: r.base_rate,
            bio: r.bio,
            skills: r.skills ?? [],
            isActive: r.is_active,
            isVerified: r.is_verified,
            isSuspended: r.is_suspended,
            rating: Number(r.rating),
            reviewCount: r.review_count,
            completedJobs: r.completed_jobs,
            joinedDate: r.joined_date,
            availabilityHours: r.availability_hours,
            avatarBg: r.avatar_bg,
            portfolio: r.portfolio ?? [],
            reviews: r.reviews ?? [],
          };
          setData((prev) => {
            const exists = prev.workers.some((w) => w.id === mappedWorker.id);
            return {
              ...prev,
              workers: exists
                ? prev.workers.map((w) => (w.id === mappedWorker.id ? mappedWorker : w))
                : [mappedWorker, ...prev.workers],
            };
          });
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload: any) => {
          const r = payload.new;
          if (!r || !r.id || !r.booking_id) return;
          if (seenMsgIdsRef.current.has(r.id)) return;

          setData((prev) => {
            const session = prev.session;
            if (!session || session.role === 'admin') return prev;
            // Don't notify sender about their own message
            if (r.sender_role === session.role) return prev;

            const bookingId = String(r.booking_id);
            const matchedBooking = prev.bookings.find((b) => b.id === bookingId);
            const isRecipient =
              (session.role === 'worker' &&
                (matchedBooking?.workerId === session.userId ||
                  bookingId.startsWith(`INQ-${session.userId}-`))) ||
              (session.role === 'customer' &&
                (matchedBooking?.customerId === session.userId ||
                  (bookingId.startsWith('INQ-') && bookingId.endsWith(`-${session.userId}`))));

            if (!isRecipient) return prev;

            // Skip popup if user is already viewing this exact chat in a visible tab
            const isViewingThisChat =
              chatBookingRef.current?.id === bookingId && document.visibilityState === 'visible';
            if (isViewingThisChat) return prev;

            seenMsgIdsRef.current.add(r.id);

            const senderName = String(r.sender_name || (r.sender_role === 'worker' ? 'Worker' : 'Customer'));
            const mediaType = String(r.media_type || 'text');
            let body = '';
            if (mediaType === 'image') body = 'Sent a photo';
            else if (mediaType === 'video') body = 'Sent a video';
            else if (mediaType === 'audio') body = 'Sent a voice message';
            else if (mediaType === 'call_request') body = 'Requested a phone call';
            else if (mediaType === 'call_accepted') body = 'Accepted your call request';
            else if (mediaType === 'call_declined') body = 'Prefers chat only for now';
            else {
              const rawText = String(r.text || 'New message').trim();
              body = rawText.length > 80 ? `${rawText.slice(0, 77)}...` : rawText;
            }

            showBrowserNotification(`💬 ${senderName}`, body);
            addToast('info', `New message from ${senderName}: ${body}`);
            return prev;
          });
        }
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [addToast]);

  // Handle clickable Supabase email verification / Forgot PIN magic link return (ONLY when arriving via link!)
  useEffect(() => {
    if (!supabase) return;
    const isMagicLinkReturn =
      window.location.hash.includes('access_token=') ||
      window.location.search.includes('code=') ||
      window.location.search.includes('type=magiclink');
    if (!isMagicLinkReturn) return;

    const handledKey = 'kelsasetu_pin_reset_handled';
    const { data: authSub } = supabase.auth.onAuthStateChange((event, supaSession) => {
      if (event === 'SIGNED_IN' && supaSession?.user?.email && !sessionStorage.getItem(handledKey)) {
        sessionStorage.setItem(handledKey, '1');
        const email = supaSession.user.email.toLowerCase();
        // Clean URL token immediately so refresh never re-triggers the modal
        window.history.replaceState({}, '', window.location.pathname);
        setData((prev) => {
          const matchWorker = prev.workers.find((w) => w.email.toLowerCase() === email);
          const matchCustomer = prev.customers.find((c) => c.email.toLowerCase() === email);
          if (matchWorker) {
            setActiveView('worker-dashboard');
            setShowPinResetModal(true);
            addToast('success', 'Email verified! Please set your new 4-digit PIN.');
            return {
              ...prev,
              session: { role: 'worker', userId: matchWorker.id, name: matchWorker.name },
            };
          }
          if (matchCustomer) {
            setActiveView('customer-bookings');
            setShowPinResetModal(true);
            addToast('success', 'Email verified! Please set your new 4-digit PIN.');
            return {
              ...prev,
              session: { role: 'customer', userId: matchCustomer.id, name: matchCustomer.name },
            };
          }
          return prev;
        });
      }
    });
    return () => {
      authSub.subscription.unsubscribe();
    };
  }, [addToast]);

  const openAuth = (defaultRole: UserRole = 'customer', defaultMode: 'login' | 'signup' = 'login') => {
    setAuthRole(defaultRole);
    setAuthMode(defaultMode);
    setAuthOpen(true);
  };

  const handleLoginSuccess = (session: Session) => {
    saveSession(session);
    setData((prev) => ({ ...prev, session }));
    if (session.role === 'worker') setActiveView('worker-dashboard');
    else if (session.role === 'admin') setActiveView('admin-panel');
    else setActiveView('marketplace');
  };

  const handleLogout = () => {
    saveSession(null);
    setData((prev) => ({ ...prev, session: null }));
    setActiveView('marketplace');
    addToast('info', 'Signed out successfully.');
  };

  const handleRegisterCustomer = (customer: Customer) => {
    setData((prev) => ({ ...prev, customers: [customer, ...prev.customers] }));
    void syncCustomerToCloud(customer);
  };

  const handleRegisterWorker = (worker: Worker) => {
    setData((prev) => ({ ...prev, workers: [worker, ...prev.workers] }));
    void syncWorkerToCloud(worker);
  };

  const handleConfirmBooking = (booking: Booking) => {
    setData((prev) => ({
      ...prev,
      bookings: [booking, ...prev.bookings],
    }));
    void syncBookingToCloud(booking);
    addToast('success', `Job request ${booking.id} sent! Pay after worker accepts.`);
  };

  const handlePayBooking = (bookingId: string, method: Booking['paymentMethod']) => {
    const txnId = generateTxnId(method);
    setData((prev) => {
      const nextBookings = prev.bookings.map((b) =>
        b.id === bookingId
          ? { ...b, paymentMethod: method, paymentStatus: 'paid' as const, transactionId: txnId }
          : b
      );
      const changed = nextBookings.find((b) => b.id === bookingId);
      if (changed) void syncBookingToCloud(changed);
      return { ...prev, bookings: nextBookings };
    });
    addToast('success', `Payment successful! Txn ID: ${txnId}`);
  };

  const handleCancelBooking = (bookingId: string) => {
    setData((prev) => {
      const nextBookings = prev.bookings.map((b) =>
        b.id === bookingId
          ? { ...b, status: 'cancelled' as const, paymentStatus: b.paymentStatus === 'paid' ? ('refunded' as const) : ('pending' as const) }
          : b
      );
      const changed = nextBookings.find((b) => b.id === bookingId);
      if (changed) void syncBookingToCloud(changed);
      return { ...prev, bookings: nextBookings };
    });
    addToast('info', 'Booking cancelled.');
  };

  const handleRateBooking = (bookingId: string, rating: number, comment: string) => {
    const booking = data.bookings.find((b) => b.id === bookingId);
    if (!booking) return;

    setData((prev) => {
      const nextBookings = prev.bookings.map((b) =>
        b.id === bookingId ? { ...b, rated: true, rating, reviewComment: comment } : b
      );
      const nextWorkers = prev.workers.map((w) => {
        if (w.id !== booking.workerId) return w;
        const newCount = w.reviewCount + 1;
        const newRating = (w.rating * w.reviewCount + rating) / newCount;
        const updatedWorker = {
          ...w,
          rating: Number(newRating.toFixed(2)),
          reviewCount: newCount,
          reviews: [
            {
              id: generateId('r'),
              customerName: booking.customerName,
              rating,
              comment,
              date: new Date().toISOString().slice(0, 10),
            },
            ...w.reviews,
          ],
        };
        void syncWorkerToCloud(updatedWorker);
        return updatedWorker;
      });
      const changedBooking = nextBookings.find((b) => b.id === bookingId);
      if (changedBooking) void syncBookingToCloud(changedBooking);
      return { ...prev, bookings: nextBookings, workers: nextWorkers };
    });
    addToast('success', 'Thank you for rating the worker!');
  };

  const handleToggleWorkerActive = (workerId: string) => {
    const target = data.workers.find((w) => w.id === workerId);
    if (!target) return;
    const nextState = !target.isActive;
    const updated = { ...target, isActive: nextState };
    setData((prev) => ({
      ...prev,
      workers: prev.workers.map((w) => (w.id === workerId ? updated : w)),
    }));
    void syncWorkerToCloud(updated);
    addToast(
      nextState ? 'success' : 'info',
      nextState ? 'You are now ACTIVE and visible to customers!' : 'You are now OFFLINE.'
    );
  };

  const handleUpdateWorker = (updated: Worker) => {
    setData((prev) => ({
      ...prev,
      workers: prev.workers.map((w) => (w.id === updated.id ? updated : w)),
    }));
    void syncWorkerToCloud(updated);
  };

  const handleResetPin = (role: UserRole, userId: string, newPin: string) => {
    if (role === 'worker') {
      setData((prev) => {
        const nextWorkers = prev.workers.map((w) => {
          if (w.id !== userId) return w;
          const updatedW = { ...w, password: newPin };
          void syncWorkerToCloud(updatedW);
          return updatedW;
        });
        return { ...prev, workers: nextWorkers };
      });
    } else if (role === 'customer') {
      setData((prev) => {
        const nextCustomers = prev.customers.map((c) => {
          if (c.id !== userId) return c;
          const updatedC = { ...c, password: newPin };
          void syncCustomerToCloud(updatedC);
          return updatedC;
        });
        return { ...prev, customers: nextCustomers };
      });
    }
  };

  const handleUpdateBookingStatus = (bookingId: string, status: Booking['status']) => {
    const target = data.bookings.find((b) => b.id === bookingId);
    setData((prev) => {
      const nextBookings = prev.bookings.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              status,
              paymentStatus: status === 'completed' ? ('paid' as const) : b.paymentStatus,
            }
          : b
      );
      const changedBooking = nextBookings.find((b) => b.id === bookingId);
      if (changedBooking) void syncBookingToCloud(changedBooking);

      const nextWorkers =
        status === 'completed' && target
          ? prev.workers.map((w) => {
              if (w.id !== target.workerId) return w;
              const updatedW = { ...w, completedJobs: w.completedJobs + 1 };
              void syncWorkerToCloud(updatedW);
              return updatedW;
            })
          : prev.workers;

      return { ...prev, bookings: nextBookings, workers: nextWorkers };
    });
    addToast('success', `Booking ${bookingId} marked as ${status.replace('_', ' ')}.`);
  };

  const handleVerifyWorker = (workerId: string) => {
    setData((prev) => {
      const nextWorkers = prev.workers.map((w) => {
        if (w.id !== workerId) return w;
        const updatedW = { ...w, isVerified: !w.isVerified };
        void syncWorkerToCloud(updatedW);
        return updatedW;
      });
      return { ...prev, workers: nextWorkers };
    });
    addToast('success', 'Worker verification status updated.');
  };

  const handleSuspendWorker = (workerId: string) => {
    setData((prev) => {
      const nextWorkers = prev.workers.map((w) => {
        if (w.id !== workerId) return w;
        const updatedW = { ...w, isSuspended: !w.isSuspended, isActive: w.isSuspended ? w.isActive : false };
        void syncWorkerToCloud(updatedW);
        return updatedW;
      });
      return { ...prev, workers: nextWorkers };
    });
    addToast('info', 'Worker account status updated.');
  };

  const handleDeleteWorker = async (workerId: string) => {
    const target = data.workers.find((w) => w.id === workerId);
    const res = await deleteWorkerFromCloud(workerId);
    if (!res.ok) {
      addToast('error', `Failed to delete worker from cloud: ${res.error || 'Unknown error'}`);
      return;
    }
    setData((prev) => ({
      ...prev,
      workers: prev.workers.filter((w) => w.id !== workerId),
      bookings: prev.bookings.filter((b) => b.workerId !== workerId),
      session:
        prev.session?.role === 'worker' && prev.session.userId === workerId
          ? null
          : prev.session,
    }));
    if (selectedWorkerId === workerId) setSelectedWorkerId(null);
    if (bookingWorkerId === workerId) setBookingWorkerId(null);
    if (chatBooking?.workerId === workerId) setChatBooking(null);
    addToast('success', `Deleted worker "${target?.name || workerId}" and associated data.`);
  };

  const handleAddCategory = (category: Category) => {
    setData((prev) => ({ ...prev, categories: [...prev.categories, category] }));
    void syncCategoryToCloud(category);
  };

  const handleToggleCategory = (categoryId: string) => {
    setData((prev) => {
      const nextCats = prev.categories.map((c) => {
        if (c.id !== categoryId) return c;
        const updatedC = { ...c, active: !c.active };
        void syncCategoryToCloud(updatedC);
        return updatedC;
      });
      return { ...prev, categories: nextCats };
    });
  };

  const handleResetDemo = () => {
    const fresh = resetData();
    setData(fresh);
    setActiveView('marketplace');
    addToast('info', 'Demo data has been reset to defaults.');
  };

  const activeWorkersCount = data.workers.filter((w) => !w.isSuspended && w.isActive).length;
  const selectedWorker = data.workers.find((w) => w.id === selectedWorkerId) || null;
  const bookingWorker = data.workers.find((w) => w.id === bookingWorkerId) || null;
  const loggedInWorker =
    data.session?.role === 'worker'
      ? data.workers.find((w) => w.id === data.session?.userId) || null
      : null;
  const loggedInCustomer =
    data.session?.role === 'customer'
      ? data.customers.find((c) => c.id === data.session?.userId) || null
      : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar
        activeView={activeView}
        onNavigate={setActiveView}
        session={data.session}
        activeWorkersCount={activeWorkersCount}
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'en' ? 'kn' : 'en'))}
        onOpenAuth={openAuth}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        {/* Clean Customer Sub-tabs inside Find Workers */}
        {(activeView === 'marketplace' || activeView === 'customer-bookings') && (
          <div className="bg-white border-b border-slate-200/80">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-2 py-2.5">
              <button
                onClick={() => setActiveView('marketplace')}
                className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all ${
                  activeView === 'marketplace'
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                {lang === 'kn' ? 'ಕೆಲಸಗಾರರನ್ನು ಹುಡುಕಿ' : 'Search & Book'}
              </button>
              <button
                onClick={() => {
                  if (data.session?.role === 'customer') {
                    setActiveView('customer-bookings');
                  } else {
                    openAuth('customer', 'login');
                  }
                }}
                className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all ${
                  activeView === 'customer-bookings'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <CalendarCheck className="w-3.5 h-3.5" />
                {lang === 'kn' ? 'ನನ್ನ ಬುಕಿಂಗ್' : 'My Bookings'}
              </button>
            </div>
          </div>
        )}

        {activeView === 'marketplace' && (
          <MarketplaceView
            categories={data.categories}
            workers={data.workers}
            lang={lang}
            onSelectWorker={(w) => setSelectedWorkerId(w.id)}
            onBookWorker={(w) => setBookingWorkerId(w.id)}
            onJoinAsWorker={() => openAuth('worker', 'signup')}
            onToast={addToast}
          />
        )}

        {activeView === 'customer-bookings' && (
          <CustomerBookingsView
            bookings={data.bookings}
            session={data.session}
            onCancelBooking={handleCancelBooking}
            onRateBooking={handleRateBooking}
            onOpenChat={(b) => setChatBooking(b)}
            onPayBooking={handlePayBooking}
            onFindWorkers={() => setActiveView('marketplace')}
          />
        )}

        {activeView === 'worker-dashboard' && loggedInWorker && (
          <WorkerDashboardView
            worker={loggedInWorker}
            categories={data.categories}
            bookings={data.bookings}
            onToggleActive={handleToggleWorkerActive}
            onUpdateWorker={handleUpdateWorker}
            onUpdateBookingStatus={handleUpdateBookingStatus}
            onOpenChat={(b) => setChatBooking(b)}
            onToast={addToast}
          />
        )}

        {activeView === 'admin-panel' && data.session?.role === 'admin' && (
          <AdminPanelView
            categories={data.categories}
            workers={data.workers}
            customers={data.customers}
            bookings={data.bookings}
            onVerifyWorker={handleVerifyWorker}
            onSuspendWorker={handleSuspendWorker}
            onDeleteWorker={handleDeleteWorker}
            onAddCategory={handleAddCategory}
            onToggleCategory={handleToggleCategory}
            onResetDemo={handleResetDemo}
            onToast={addToast}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2 font-bold text-slate-800">
            <div className="w-6 h-6 rounded-lg bg-teal-600 text-white flex items-center justify-center">
              <Wrench className="w-3.5 h-3.5" />
            </div>
            KelsaSetu (ಕೆಲಸಸೇತು)
          </div>
          <div className="text-center">
            Find trusted local plumbers, electricians, carpenters & more · 100% Free-to-Host Web App
          </div>
          <div className="flex gap-4 font-semibold">
            <a href="/guides/" className="hover:text-teal-700">
              Guides & Tips
            </a>
            <button onClick={() => openAuth('worker', 'login')} className="hover:text-teal-700">
              Worker Login
            </button>
            <button onClick={() => openAuth('admin', 'login')} className="hover:text-slate-900">
              Admin Panel
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <WorkerProfileModal
        worker={selectedWorker}
        category={data.categories.find((c) => c.id === selectedWorker?.categoryId)}
        onClose={() => setSelectedWorkerId(null)}
        onBook={(w) => {
          setSelectedWorkerId(null);
          setBookingWorkerId(w.id);
        }}
        onPreBookChat={(w) => {
          const customerId = data.session?.userId || 'guest';
          const customerName = data.session?.name || 'Customer';
          const inquiryId = `INQ-${w.id}-${customerId}`;
          const existing = data.bookings.find((b) => b.id === inquiryId);
          if (existing) {
            setSelectedWorkerId(null);
            setChatBooking(existing);
            return;
          }
          const inquiryBooking: Booking = {
            id: inquiryId,
            customerId,
            customerName,
            customerPhone: loggedInCustomer?.phone || '',
            workerId: w.id,
            workerName: w.name,
            categoryId: w.categoryId,
            serviceTitle: 'Pre-booking Problem Check',
            address: w.location,
            location: w.location,
            scheduledDate: new Date().toISOString().slice(0, 10),
            scheduledTime: 'Flexible',
            notes: 'Customer wants to explain the problem before confirming booking.',
            baseAmount: w.baseRate,
            platformFee: Math.round(w.baseRate * 0.1),
            totalAmount: w.baseRate + Math.round(w.baseRate * 0.1),
            paymentMethod: 'cash',
            paymentStatus: 'pending',
            status: 'in_review',
            createdAt: new Date().toISOString(),
          };
          setData((prev) => ({
            ...prev,
            bookings: prev.bookings.some((b) => b.id === inquiryId)
              ? prev.bookings
              : [inquiryBooking, ...prev.bookings],
          }));
          void syncBookingToCloud(inquiryBooking);
          setSelectedWorkerId(null);
          setChatBooking(inquiryBooking);
        }}
      />

      <BookingPaymentModal
        worker={bookingWorker}
        category={data.categories.find((c) => c.id === bookingWorker?.categoryId)}
        session={data.session}
        customerPhone={loggedInCustomer?.phone}
        onClose={() => setBookingWorkerId(null)}
        onConfirmBooking={handleConfirmBooking}
        onOpenChat={(b) => setChatBooking(b)}
      />

      <AuthModal
        isOpen={authOpen}
        defaultRole={authRole}
        defaultMode={authMode}
        categories={data.categories}
        workers={data.workers}
        customers={data.customers}
        onClose={() => setAuthOpen(false)}
        onLoginSuccess={handleLoginSuccess}
        onRegisterCustomer={handleRegisterCustomer}
        onRegisterWorker={handleRegisterWorker}
        onResetPin={handleResetPin}
        onToast={addToast}
      />

      <InstallAppBanner />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <BookingChatModal
        booking={chatBooking}
        workerPhone={data.workers.find((w) => w.id === chatBooking?.workerId)?.phone}
        senderRole={data.session?.role || 'customer'}
        senderName={data.session?.name || chatBooking?.customerName || 'User'}
        onClose={() => setChatBooking(null)}
        onToast={addToast}
      />

      {/* Automatic Set New 4-Digit PIN modal after email verification link */}
      {showPinResetModal && data.session && data.session.role !== 'admin' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm border border-slate-200 p-6 space-y-4 animate-slide-up">
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">Set Your New 4-Digit PIN</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Email verified for <strong>{data.session.name}</strong>. Create a new 4-digit PIN for future logins.
              </p>
            </div>
            {resetPinError && (
              <div className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                {resetPinError}
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setResetPinError('');
                if (resetNewPin.length !== 4) {
                  setResetPinError('Please enter exactly 4 digits.');
                  return;
                }
                if (resetNewPin !== resetConfirmPin) {
                  setResetPinError('Both 4-digit PINs must match.');
                  return;
                }
                if (data.session) {
                  handleResetPin(data.session.role, data.session.userId, resetNewPin);
                  addToast('success', 'New 4-digit PIN saved to cloud!');
                }
                setResetNewPin('');
                setResetConfirmPin('');
                setShowPinResetModal(false);
                sessionStorage.removeItem('kelsasetu_pin_reset_handled');
                void supabase?.auth.signOut();
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">New PIN</label>
                  <input
                    required
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={resetNewPin}
                    onChange={(e) => setResetNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="••••"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm tracking-[0.4em] font-bold text-center"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm PIN</label>
                  <input
                    required
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={resetConfirmPin}
                    onChange={(e) => setResetConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="••••"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm tracking-[0.4em] font-bold text-center"
                  />
                </div>
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowPinResetModal(false);
                    sessionStorage.removeItem('kelsasetu_pin_reset_handled');
                    void supabase?.auth.signOut();
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Skip
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm"
                >
                  Save New PIN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
