import React, { useState } from 'react';
import {
  Users,
  Briefcase,
  IndianRupee,
  ShieldCheck,
  BadgeCheck,
  Ban,
  CheckCircle2,
  Plus,
  RotateCcw,
  Layers,
  Search,
  Activity,
  Eye,
  X,
  Database,
  Trash2,
} from 'lucide-react';
import type { Booking, Category, Customer, Worker } from '../types';
import { formatCurrency } from '../data/store';
import { isSupabaseConfigured } from '../data/supabaseSync';
import { CategoryIcon } from './CategoryIcon';

interface AdminPanelViewProps {
  categories: Category[];
  workers: Worker[];
  customers: Customer[];
  bookings: Booking[];
  onVerifyWorker: (workerId: string) => void;
  onSuspendWorker: (workerId: string) => void;
  onDeleteWorker: (workerId: string) => void;
  onAddCategory: (category: Category) => void;
  onToggleCategory: (categoryId: string) => void;
  onResetDemo: () => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  categories,
  workers,
  customers,
  bookings,
  onVerifyWorker,
  onSuspendWorker,
  onDeleteWorker,
  onAddCategory,
  onToggleCategory,
  onResetDemo,
  onToast,
}) => {
  const [tab, setTab] = useState<'workers' | 'bookings' | 'customers' | 'categories'>('workers');
  const [workerSearch, setWorkerSearch] = useState('');
  const [kycWorker, setKycWorker] = useState<Worker | null>(null);

  // New category form
  const [catName, setCatName] = useState('');
  const [catKannada, setCatKannada] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catRate, setCatRate] = useState('299');

  const activeWorkersCount = workers.filter((w) => w.isActive && !w.isSuspended).length;
  const grossRevenue = bookings
    .filter((b) => b.status !== 'cancelled')
    .reduce((sum, b) => sum + b.totalAmount, 0);
  const platformFeeTotal = bookings
    .filter((b) => b.status !== 'cancelled')
    .reduce((sum, b) => sum + b.platformFee, 0);

  const filteredWorkers = workers.filter((w) => {
    const q = workerSearch.trim().toLowerCase();
    if (!q) return true;
    const cat = categories.find((c) => c.id === w.categoryId);
    return (
      w.name.toLowerCase().includes(q) ||
      w.location.toLowerCase().includes(q) ||
      w.phone.includes(q) ||
      w.customServiceName?.toLowerCase().includes(q) ||
      cat?.name.toLowerCase().includes(q)
    );
  });

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    const slug = catName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    onAddCategory({
      id: `${slug}-${Date.now().toString(36).slice(-3)}`,
      name: catName.trim(),
      kannadaName: catKannada.trim() || catName.trim(),
      description: catDesc.trim() || `Local ${catName.trim()} services`,
      icon: 'wrench',
      baseRate: Number(catRate) || 299,
      active: true,
    });
    setCatName('');
    setCatKannada('');
    setCatDesc('');
    setCatRate('299');
    onToast('success', `Category "${catName.trim()}" added!`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-slate-900 text-white flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-teal-400" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Admin Control Panel</h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Manage workers, verification, bookings, online payments & categories
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <span
            className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
              isSupabaseConfigured
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            {isSupabaseConfigured ? 'Cloud DB Connected' : 'Local Demo Mode'}
          </span>
          <button
            onClick={onResetDemo}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 flex items-center justify-between">
            Total Workers <Briefcase className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1.5">{workers.length}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 flex items-center justify-between">
            Active Live <Activity className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1.5">{activeWorkersCount}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 flex items-center justify-between">
            Customers <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1.5">{customers.length}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-semibold text-slate-500 flex items-center justify-between">
            Gross Volume <IndianRupee className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1.5">
            {formatCurrency(grossRevenue)}
          </div>
        </div>
        <div className="bg-gradient-to-br from-slate-900 to-teal-950 text-white rounded-2xl p-4 shadow-sm col-span-2 lg:col-span-1">
          <div className="text-xs font-semibold text-teal-200">Platform Commission</div>
          <div className="text-2xl font-extrabold mt-1.5">{formatCurrency(platformFeeTotal)}</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-slate-200/70 p-1 rounded-xl w-fit">
        {[
          { id: 'workers' as const, label: `Workers (${workers.length})`, icon: Briefcase },
          { id: 'bookings' as const, label: `Bookings (${bookings.length})`, icon: IndianRupee },
          { id: 'customers' as const, label: `Customers (${customers.length})`, icon: Users },
          { id: 'categories' as const, label: `Categories (${categories.length})`, icon: Layers },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all ${
                tab === t.id ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* Workers Table */}
      {tab === 'workers' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="font-extrabold text-slate-900 text-sm">Manage Workers</h3>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={workerSearch}
                onChange={(e) => setWorkerSearch(e.target.value)}
                placeholder="Search worker, trade, area..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-100">
                <tr>
                  <th className="px-4 py-3">Worker</th>
                  <th className="px-4 py-3">Trade</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Live Status</th>
                  <th className="px-4 py-3">Rate / Jobs</th>
                  <th className="px-4 py-3">Verification</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredWorkers.map((w) => {
                  const cat = categories.find((c) => c.id === w.categoryId);
                  return (
                    <tr key={w.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">{w.name}</div>
                        <div className="text-[11px] text-slate-500">+91 {w.phone}</div>
                      </td>
                      <td className="px-4 py-3 font-semibold text-teal-700">
                        {w.customServiceName ? `${w.customServiceName}` : cat?.name || w.categoryId}
                        {w.customServiceName && (
                          <span className="block text-[10px] font-medium text-slate-400">
                            (Other / Manual)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{w.location}</td>
                      <td className="px-4 py-3">
                        {w.isSuspended ? (
                          <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold">
                            Suspended
                          </span>
                        ) : w.isActive ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold">
                            ● Active
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold">
                            Offline
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-bold text-slate-900">{formatCurrency(w.baseRate)}</span>
                        <span className="text-slate-400"> · {w.completedJobs} jobs</span>
                      </td>
                      <td className="px-4 py-3">
                        {w.isVerified ? (
                          <span className="inline-flex items-center gap-1 text-teal-700 font-bold">
                            <BadgeCheck className="w-4 h-4" /> Verified
                          </span>
                        ) : (
                          <span className="text-amber-600 font-semibold">Unverified</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <button
                            onClick={() => setKycWorker(w)}
                            className="px-2.5 py-1.5 rounded-lg font-bold text-[11px] bg-indigo-50 text-indigo-700 hover:bg-indigo-100 flex items-center gap-1"
                            title="Inspect Aadhaar, photo & addresses"
                          >
                            <Eye className="w-3 h-3" /> KYC
                          </button>
                          <button
                            onClick={() => onVerifyWorker(w.id)}
                            className={`px-2.5 py-1.5 rounded-lg font-bold text-[11px] transition-colors ${
                              w.isVerified
                                ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                : 'bg-teal-600 text-white hover:bg-teal-700'
                            }`}
                          >
                            {w.isVerified ? 'Unverify' : 'Verify'}
                          </button>
                          <button
                            onClick={() => onSuspendWorker(w.id)}
                            className={`px-2.5 py-1.5 rounded-lg font-bold text-[11px] flex items-center gap-1 ${
                              w.isSuspended
                                ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                                : 'bg-rose-50 text-rose-600 hover:bg-rose-100'
                            }`}
                          >
                            {w.isSuspended ? (
                              <>
                                <CheckCircle2 className="w-3 h-3" /> Restore
                              </>
                            ) : (
                              <>
                                <Ban className="w-3 h-3" /> Suspend
                              </>
                            )}
                          </button>
                          <button
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Delete "${w.name}" permanently? This also removes their bookings and chats.`
                                )
                              ) {
                                onDeleteWorker(w.id);
                              }
                            }}
                            className="px-2.5 py-1.5 rounded-lg font-bold text-[11px] bg-red-600 text-white hover:bg-red-700 flex items-center gap-1"
                            title="Delete worker permanently"
                          >
                            <Trash2 className="w-3 h-3" /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Bookings & Payments */}
      {tab === 'bookings' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-100">
                <tr>
                  <th className="px-4 py-3">Booking ID</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Worker</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-extrabold text-slate-900">{b.id}</td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-800">{b.serviceTitle}</div>
                      <div className="text-[11px] text-slate-400">
                        {b.scheduledDate} · {b.location}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{b.customerName}</td>
                    <td className="px-4 py-3 font-semibold text-teal-700">{b.workerName}</td>
                    <td className="px-4 py-3">
                      <div className="font-extrabold text-slate-900">{formatCurrency(b.totalAmount)}</div>
                      <div className="text-[10px] text-slate-400">
                        Fee: {formatCurrency(b.platformFee)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                          b.paymentStatus === 'paid'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {b.paymentStatus} · {b.paymentMethod}
                      </span>
                      {b.transactionId && (
                        <div className="text-[10px] text-slate-400 mt-0.5">{b.transactionId}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 capitalize font-bold text-slate-700">
                      {b.status.replace('_', ' ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Customers */}
      {tab === 'customers' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {customers.map((c) => {
            const count = bookings.filter((b) => b.customerId === c.id).length;
            return (
              <div key={c.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-teal-100 text-teal-800 font-extrabold flex items-center justify-center">
                    {c.name.charAt(0)}
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 text-sm">{c.name}</div>
                    <div className="text-xs text-slate-500">+91 {c.phone}</div>
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex justify-between text-xs">
                  <span className="text-slate-500">{c.location}, {c.city}</span>
                  <span className="font-bold text-teal-700">{count} booking{count === 1 ? '' : 's'}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Categories Manager */}
      {tab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCreateCategory}
            className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 h-fit shadow-xs"
          >
            <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-teal-600" /> Add Service Category
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category Name *</label>
              <input
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="e.g. Pest Control"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kannada Label</label>
              <input
                value={catKannada}
                onChange={(e) => setCatKannada(e.target.value)}
                placeholder="e.g. ಕೀಟ ನಿಯಂತ್ರಣ"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Base Rate (₹)</label>
              <input
                type="number"
                value={catRate}
                onChange={(e) => setCatRate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Short Description</label>
              <input
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="What does this service include?"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold"
            >
              Add Category
            </button>
          </form>

          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className={`bg-white rounded-2xl border p-4 flex items-start justify-between gap-3 ${
                  cat.active ? 'border-slate-200' : 'border-slate-200/60 opacity-60'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                    <CategoryIcon icon={cat.icon} className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 text-sm">
                      {cat.name}{' '}
                      <span className="text-xs font-medium text-slate-500">({cat.kannadaName})</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{cat.description}</p>
                    <div className="text-xs font-bold text-teal-700 mt-1">
                      Base: {formatCurrency(cat.baseRate)}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => onToggleCategory(cat.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 ${
                    cat.active
                      ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat.active ? 'Active' : 'Hidden'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Admin KYC Inspection Modal */}
      {kycWorker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto border border-slate-200 animate-slide-up">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Worker KYC Details</h3>
                <p className="text-xs text-slate-500">{kycWorker.name} · +91 {kycWorker.phone}</p>
              </div>
              <button
                onClick={() => setKycWorker(null)}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="flex items-center gap-3">
                <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${kycWorker.avatarBg} text-white flex items-center justify-center font-extrabold text-lg overflow-hidden shrink-0`}>
                  {kycWorker.photoUrl ? (
                    <img src={kycWorker.photoUrl} alt={kycWorker.name} className="w-full h-full object-cover" />
                  ) : (
                    kycWorker.name.split(' ').map((n) => n[0]).slice(0, 2).join('')
                  )}
                </div>
                <div>
                  <div className="font-bold text-slate-900 text-sm">{kycWorker.name}</div>
                  <div className="text-teal-700 font-semibold">
                    {kycWorker.customServiceName || categories.find((c) => c.id === kycWorker.categoryId)?.name}
                  </div>
                  <div className="text-slate-500 mt-0.5">
                    Experience: <strong>{kycWorker.experienceYears} years</strong> · Rate: <strong>{formatCurrency(kycWorker.baseRate)}</strong>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="font-bold text-slate-500 uppercase text-[10px] mb-1">Current Address</div>
                  <div className="text-slate-800">{kycWorker.currentAddress || kycWorker.location}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="font-bold text-slate-500 uppercase text-[10px] mb-1">Permanent Address</div>
                  <div className="text-slate-800">{kycWorker.permanentAddress || 'Not provided'}</div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-indigo-900">Aadhaar Number</span>
                  <span className="font-extrabold text-indigo-950 tracking-widest">
                    {kycWorker.aadhaarNumber || 'Not submitted'}
                  </span>
                </div>
                {kycWorker.aadhaarImageUrl ? (
                  <img
                    src={kycWorker.aadhaarImageUrl}
                    alt="Aadhaar card"
                    className="w-full max-h-56 object-contain rounded-lg border border-indigo-200 bg-white"
                  />
                ) : (
                  <div className="text-[11px] text-indigo-700/80 py-2">
                    No Aadhaar card image uploaded yet.
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  onClick={() => {
                    if (
                      window.confirm(
                        `Delete "${kycWorker.name}" permanently? This also removes their bookings and chats.`
                      )
                    ) {
                      onDeleteWorker(kycWorker.id);
                      setKycWorker(null);
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 font-bold text-xs flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete Worker
                </button>
                <div className="flex gap-2">
                  <button
                    onClick={() => setKycWorker(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50"
                  >
                    Close
                  </button>
                  <button
                    onClick={() => {
                      onVerifyWorker(kycWorker.id);
                      setKycWorker({ ...kycWorker, isVerified: !kycWorker.isVerified });
                    }}
                    className={`px-4 py-2 rounded-xl font-bold text-white ${
                      kycWorker.isVerified
                        ? 'bg-slate-600 hover:bg-slate-700'
                        : 'bg-teal-600 hover:bg-teal-700'
                    }`}
                  >
                    {kycWorker.isVerified ? 'Remove Verification' : 'Approve & Verify Worker'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
