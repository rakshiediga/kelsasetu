import React, { useEffect, useState } from 'react';
import {
  X,
  CreditCard,
  Smartphone,
  Building2,
  Banknote,
  CheckCircle2,
  Lock,
  Calendar,
  MapPin,
  ArrowRight,
  Loader2,
  Phone,
  MessageCircle,
} from 'lucide-react';
import type { Booking, Category, PaymentMethod, Session, Worker } from '../types';
import { formatCurrency, generateBookingCode, generateTxnId } from '../data/store';

interface BookingPaymentModalProps {
  worker: Worker | null;
  category?: Category;
  session: Session | null;
  customerPhone?: string;
  onClose: () => void;
  onConfirmBooking: (booking: Booking) => void;
  onOpenChat: (booking: Booking) => void;
}

export const BookingPaymentModal: React.FC<BookingPaymentModalProps> = ({
  worker,
  category,
  session,
  customerPhone,
  onClose,
  onConfirmBooking,
  onOpenChat,
}) => {
  const [step, setStep] = useState<'details' | 'payment' | 'processing' | 'done'>('details');
  const [serviceTitle, setServiceTitle] = useState('');
  const [customerName, setCustomerName] = useState(session?.name || '');
  const [phone, setPhone] = useState(customerPhone || '');
  const [address, setAddress] = useState('');
  const [scheduledDate, setScheduledDate] = useState(
    new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const [scheduledTime, setScheduledTime] = useState('10:00 AM');
  const [notes, setNotes] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [upiId, setUpiId] = useState('name@okaxis');
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  useEffect(() => {
    if (worker) {
      setStep('details');
      setConfirmedBooking(null);
      setServiceTitle('');
      setAddress('');
      setNotes('');
    }
  }, [worker?.id]);

  if (!worker) return null;

  const baseAmount = worker.baseRate;
  const platformFee = 0; // Free launch offer — ₹0 platform fee
  const totalAmount = baseAmount + platformFee;

  const handleDetailsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStep('processing');
    setTimeout(() => {
      const booking: Booking = {
        id: generateBookingCode(),
        customerId: session?.userId || 'guest',
        customerName: customerName.trim() || 'Guest Customer',
        customerPhone: phone.trim() || '9800000000',
        workerId: worker.id,
        workerName: worker.name,
        categoryId: worker.categoryId,
        serviceTitle: serviceTitle.trim() || `${category?.name || 'Home'} Service Visit`,
        address: address.trim(),
        location: worker.location,
        scheduledDate,
        scheduledTime,
        notes: notes.trim(),
        baseAmount,
        platformFee,
        totalAmount,
        paymentMethod: 'upi',
        paymentStatus: 'pending',
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      setConfirmedBooking(booking);
      onConfirmBooking(booking);
      setStep('done');
    }, 600);
  };

  const handlePayNow = () => {
    setStep('processing');
    setTimeout(() => {
      const txnId = paymentMethod === 'cash' ? undefined : generateTxnId(paymentMethod);
      const booking: Booking = {
        id: generateBookingCode(),
        customerId: session?.userId || 'guest',
        customerName: customerName.trim() || 'Guest Customer',
        customerPhone: phone.trim() || '9800000000',
        workerId: worker.id,
        workerName: worker.name,
        categoryId: worker.categoryId,
        serviceTitle: serviceTitle.trim() || `${category?.name || 'Home'} Service Visit`,
        address: address.trim(),
        location: worker.location,
        scheduledDate,
        scheduledTime,
        notes: notes.trim(),
        baseAmount,
        platformFee,
        totalAmount,
        paymentMethod,
        paymentStatus: paymentMethod === 'cash' ? 'pending' : 'paid',
        transactionId: txnId,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      setConfirmedBooking(booking);
      onConfirmBooking(booking);
      setStep('done');
    }, 1100);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto animate-slide-up border border-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-indigo-100 bg-gradient-to-r from-indigo-600 to-blue-600 text-white">
          <div>
            <h2 className="text-lg font-extrabold">
              {step === 'details'
                ? 'Book Service'
                : step === 'payment'
                ? 'Online Payment'
                : step === 'processing'
                ? 'Processing Payment...'
                : 'Booking Confirmed!'}
            </h2>
            <p className="text-xs text-indigo-100">
              {worker.name} · {category?.name} · {worker.location}
            </p>
          </div>
          {step !== 'processing' && (
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-white/80 hover:bg-white/15 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Step 1: Details */}
        {step === 'details' && (
          <form onSubmit={handleDetailsSubmit} className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                What work do you need? *
              </label>
              <input
                required
                value={serviceTitle}
                onChange={(e) => setServiceTitle(e.target.value)}
                placeholder={`e.g. ${
                  worker.categoryId === 'plumber'
                    ? 'Kitchen sink leak repair'
                    : worker.categoryId === 'electrician'
                    ? 'Ceiling fan installation'
                    : 'Door lock repair'
                }`}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Your Name *</label>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Full name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                />
              </div>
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
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Address / Landmark *
              </label>
              <input
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House No, Street, Area"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Time</label>
                <select
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                >
                  <option>08:30 AM</option>
                  <option>10:00 AM</option>
                  <option>11:30 AM</option>
                  <option>02:00 PM</option>
                  <option>04:00 PM</option>
                  <option>06:00 PM</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Notes (optional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any extra details or tools needed..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
              />
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Worker Visit Charge</span>
                <span className="font-semibold">{formatCurrency(baseAmount)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Platform & Protection Fee</span>
                <span className="font-bold text-emerald-700">₹0 (Free Launch)</span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between font-extrabold text-slate-900">
                <span>Due Now</span>
                <span className="text-emerald-700">₹0</span>
              </div>
            </div>

            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-semibold text-emerald-900">
              No payment needed right now! First talk to {worker.name} by Call / Chat / Photo. You pay <strong>only after the worker accepts</strong>.
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-md shadow-indigo-600/20"
            >
              Send Job Request (₹0 Now)
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* Step 2: Payment */}
        {step === 'payment' && (
          <div className="p-6 space-y-4">
            <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200/70 flex items-center justify-between">
              <span className="text-xs font-bold text-teal-900">Amount to Pay</span>
              <span className="text-xl font-extrabold text-teal-800">
                {formatCurrency(totalAmount)}
              </span>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-700">Select Payment Method</div>
              {[
                {
                  id: 'upi' as PaymentMethod,
                  label: 'UPI (GPay / PhonePe / Paytm)',
                  desc: 'Instant zero-fee online payment',
                  icon: Smartphone,
                },
                {
                  id: 'card' as PaymentMethod,
                  label: 'Credit / Debit Card',
                  desc: 'Visa, Mastercard, RuPay',
                  icon: CreditCard,
                },
                {
                  id: 'netbanking' as PaymentMethod,
                  label: 'Net Banking',
                  desc: 'SBI, HDFC, ICICI, Canara & more',
                  icon: Building2,
                },
                {
                  id: 'cash' as PaymentMethod,
                  label: 'Pay After Work (Cash / UPI)',
                  desc: 'Pay directly to worker upon completion',
                  icon: Banknote,
                },
              ].map((m) => {
                const Icon = m.icon;
                const selected = paymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`w-full p-3.5 rounded-xl border text-left flex items-center gap-3 transition-all ${
                      selected
                        ? 'border-teal-600 bg-teal-50/70 ring-1 ring-teal-500'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        selected ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold text-slate-900">{m.label}</div>
                      <div className="text-xs text-slate-500">{m.desc}</div>
                    </div>
                    <div
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        selected ? 'border-teal-600' : 'border-slate-300'
                      }`}
                    >
                      {selected && <div className="w-2 h-2 rounded-full bg-teal-600" />}
                    </div>
                  </button>
                );
              })}
            </div>

            {paymentMethod === 'upi' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Enter UPI ID (Demo checkout)
                </label>
                <input
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                />
              </div>
            )}

            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 justify-center pt-1">
              <Lock className="w-3.5 h-3.5 text-emerald-600" />
              Simulated secure payment gateway (Razorpay-ready structure)
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setStep('details')}
                className="px-4 py-3 rounded-xl border border-slate-200 text-slate-700 font-bold text-sm hover:bg-slate-50"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handlePayNow}
                className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md shadow-emerald-600/20 transition-all"
              >
                {paymentMethod === 'cash'
                  ? 'Confirm Booking'
                  : `Pay ${formatCurrency(totalAmount)} Online`}
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Processing */}
        {step === 'processing' && (
          <div className="p-12 text-center space-y-3">
            <Loader2 className="w-10 h-10 text-teal-600 animate-spin mx-auto" />
            <h3 className="text-base font-bold text-slate-900">Confirming your booking...</h3>
            <p className="text-xs text-slate-500">Notifying {worker.name} securely</p>
          </div>
        )}

        {/* Step 4: Confirmed */}
        {step === 'done' && confirmedBooking && (
          <div className="p-6 text-center space-y-5">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-xl font-extrabold text-slate-900">Job Request Sent! (₹0 Paid)</h3>
              <p className="text-sm text-slate-500 mt-1">
                Booking ID: <strong className="text-slate-900">{confirmedBooking.id}</strong> · Pay after {worker.name} accepts!
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-left space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Service</span>
                <span className="font-bold text-slate-900">{confirmedBooking.serviceTitle}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Worker</span>
                <span className="font-bold text-slate-900">{confirmedBooking.workerName}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> Schedule
                </span>
                <span className="font-bold text-slate-900">
                  {confirmedBooking.scheduledDate} · {confirmedBooking.scheduledTime}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> Address
                </span>
                <span className="font-bold text-slate-900 text-right max-w-[60%] truncate">
                  {confirmedBooking.address}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between">
                <span className="text-slate-500">Payment Status</span>
                <span
                  className={`font-bold ${
                    confirmedBooking.paymentStatus === 'paid'
                      ? 'text-emerald-700'
                      : 'text-amber-700'
                  }`}
                >
                  {confirmedBooking.paymentStatus === 'paid'
                    ? `Paid Online (${confirmedBooking.transactionId})`
                    : 'Pay After Work'}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={`tel:+91${worker.phone.replace(/\D/g, '')}`}
                  className="py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors shadow-sm"
                >
                  <Phone className="w-4 h-4" /> Call Worker
                </a>
                <button
                  type="button"
                  onClick={() => {
                    const b = confirmedBooking;
                    onClose();
                    onOpenChat(b);
                  }}
                  className="py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors shadow-sm"
                >
                  <MessageCircle className="w-4 h-4" /> Private Chat
                </button>
              </div>
              <p className="text-[11px] text-slate-500">
                For your privacy, chat inside KelsaSetu or call directly (no WhatsApp sharing).
              </p>
              <button
                onClick={onClose}
                className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm"
              >
                Done & View My Bookings
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
