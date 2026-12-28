import React, { useCallback, useEffect, useState } from 'react';
import { Wrench } from 'lucide-react';
import type { AppData, Booking, Category, Customer, Session, UserRole, Worker } from './types';
import { generateId, loadData, resetData, saveData } from './data/store';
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

export function App() {
  const [data, setData] = useState<AppData>(() => loadData());
  const [activeView, setActiveView] = useState<ActiveView>('marketplace');
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(null);
  const [bookingWorkerId, setBookingWorkerId] = useState<string | null>(null);

  const [authOpen, setAuthOpen] = useState(false);
  const [authRole, setAuthRole] = useState<UserRole>('customer');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    saveData(data);
  }, [data]);

  const addToast = useCallback((type: ToastMessage['type'], text: string) => {
    setToasts((prev) => [...prev, { id: generateId('t'), type, text }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const openAuth = (defaultRole: UserRole = 'customer', defaultMode: 'login' | 'signup' = 'login') => {
    setAuthRole(defaultRole);
    setAuthMode(defaultMode);
    setAuthOpen(true);
  };

  const handleLoginSuccess = (session: Session) => {
    setData((prev) => ({ ...prev, session }));
    if (session.role === 'worker') setActiveView('worker-dashboard');
    else if (session.role === 'admin') setActiveView('admin-panel');
    else setActiveView('marketplace');
  };

  const handleLogout = () => {
    setData((prev) => ({ ...prev, session: null }));
    setActiveView('marketplace');
    addToast('info', 'Signed out successfully.');
  };

  const handleRegisterCustomer = (customer: Customer) => {
    setData((prev) => ({ ...prev, customers: [customer, ...prev.customers] }));
  };

  const handleRegisterWorker = (worker: Worker) => {
    setData((prev) => ({ ...prev, workers: [worker, ...prev.workers] }));
  };

  const handleConfirmBooking = (booking: Booking) => {
    setData((prev) => ({
      ...prev,
      bookings: [booking, ...prev.bookings],
    }));
    addToast('success', `Booking ${booking.id} confirmed!`);
  };

  const handleCancelBooking = (bookingId: string) => {
    setData((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === bookingId
          ? { ...b, status: 'cancelled', paymentStatus: b.paymentStatus === 'paid' ? 'refunded' : 'pending' }
          : b
      ),
    }));
    addToast('info', 'Booking cancelled.');
  };

  const handleRateBooking = (bookingId: string, rating: number, comment: string) => {
    const booking = data.bookings.find((b) => b.id === bookingId);
    if (!booking) return;

    setData((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === bookingId ? { ...b, rated: true, rating, reviewComment: comment } : b
      ),
      workers: prev.workers.map((w) => {
        if (w.id !== booking.workerId) return w;
        const newCount = w.reviewCount + 1;
        const newRating = (w.rating * w.reviewCount + rating) / newCount;
        return {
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
      }),
    }));
    addToast('success', 'Thank you for rating the worker!');
  };

  const handleToggleWorkerActive = (workerId: string) => {
    const target = data.workers.find((w) => w.id === workerId);
    if (!target) return;
    const nextState = !target.isActive;
    setData((prev) => ({
      ...prev,
      workers: prev.workers.map((w) => (w.id === workerId ? { ...w, isActive: nextState } : w)),
    }));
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
  };

  const handleUpdateBookingStatus = (bookingId: string, status: Booking['status']) => {
    const target = data.bookings.find((b) => b.id === bookingId);
    setData((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              status,
              paymentStatus: status === 'completed' ? 'paid' : b.paymentStatus,
            }
          : b
      ),
      workers:
        status === 'completed' && target
          ? prev.workers.map((w) =>
              w.id === target.workerId ? { ...w, completedJobs: w.completedJobs + 1 } : w
            )
          : prev.workers,
    }));
    addToast('success', `Booking ${bookingId} marked as ${status.replace('_', ' ')}.`);
  };

  const handleVerifyWorker = (workerId: string) => {
    setData((prev) => ({
      ...prev,
      workers: prev.workers.map((w) =>
        w.id === workerId ? { ...w, isVerified: !w.isVerified } : w
      ),
    }));
    addToast('success', 'Worker verification status updated.');
  };

  const handleSuspendWorker = (workerId: string) => {
    setData((prev) => ({
      ...prev,
      workers: prev.workers.map((w) =>
        w.id === workerId
          ? { ...w, isSuspended: !w.isSuspended, isActive: w.isSuspended ? w.isActive : false }
          : w
      ),
    }));
    addToast('info', 'Worker account status updated.');
  };

  const handleAddCategory = (category: Category) => {
    setData((prev) => ({ ...prev, categories: [...prev.categories, category] }));
  };

  const handleToggleCategory = (categoryId: string) => {
    setData((prev) => ({
      ...prev,
      categories: prev.categories.map((c) =>
        c.id === categoryId ? { ...c, active: !c.active } : c
      ),
    }));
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
        onOpenAuth={openAuth}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        {activeView === 'marketplace' && (
          <MarketplaceView
            categories={data.categories}
            workers={data.workers}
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
      />

      <BookingPaymentModal
        worker={bookingWorker}
        category={data.categories.find((c) => c.id === bookingWorker?.categoryId)}
        session={data.session}
        customerPhone={loggedInCustomer?.phone}
        onClose={() => setBookingWorkerId(null)}
        onConfirmBooking={handleConfirmBooking}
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
        onToast={addToast}
      />

      <InstallAppBanner />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
