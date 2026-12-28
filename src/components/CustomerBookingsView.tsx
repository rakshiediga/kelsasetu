import React, { useState } from 'react';
import {
  Calendar,
  MapPin,
  CheckCircle2,
  Clock,
  Star,
  CreditCard,
  Search,
  XCircle,
  Download,
  MessageCircle,
} from 'lucide-react';
import type { Booking, Session } from '../types';
import { formatCurrency } from '../data/store';
import { openBookingReceipt } from '../utils/receipt';

interface CustomerBookingsViewProps {
  bookings: Booking[];
  session: Session | null;
  onCancelBooking: (bookingId: string) => void;
  onRateBooking: (bookingId: string, rating: number, comment: string) => void;
  onOpenChat: (booking: Booking) => void;
  onPayBooking: (bookingId: string, method: Booking['paymentMethod']) => void;
  onFindWorkers: () => void;
}

const STATUS_BADGE: Record<Booking['status'], string> = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  in_review: 'bg-purple-50 text-purple-700 border-purple-200',
  accepted: 'bg-blue-50 text-blue-700 border-blue-200',
  in_progress: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const CustomerBookingsView: React.FC<CustomerBookingsViewProps> = ({
  bookings,
  session,
  onCancelBooking,
  onRateBooking,
  onOpenChat,
  onPayBooking,
  onFindWorkers,
}) => {
  const [ratingBookingId, setRatingBookingId] = useState<string | null>(null);
  const [ratingValue, setRatingValue] = useState(5);
  const [reviewText, setReviewText] = useState('');

  const visibleBookings = session?.role === 'customer'
    ? bookings.filter((b) => b.customerId === session.userId || b.customerId === 'guest')
    : bookings;

  const submitReview = (bookingId: string) => {
    onRateBooking(bookingId, ratingValue, reviewText.trim() || 'Great service!');
    setRatingBookingId(null);
    setRatingValue(5);
    setReviewText('');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">My Bookings</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track service status, online payment receipts, and leave worker reviews
          </p>
        </div>
        <button
          onClick={onFindWorkers}
          className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-bold flex items-center gap-2 self-start"
        >
          <Search className="w-4 h-4" /> Book New Worker
        </button>
      </div>

      {visibleBookings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
          <Clock className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-bold text-slate-800">No bookings yet</h3>
          <p className="text-sm text-slate-500 mt-1">
            Find an active plumber, electrician, or carpenter near you and book in seconds.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleBookings.map((b) => (
            <div
              key={b.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-extrabold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                      {b.id}
                    </span>
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full border capitalize ${
                        STATUS_BADGE[b.status]
                      }`}
                    >
                      {b.status.replace('_', ' ')}
                    </span>
                    {b.paymentStatus === 'paid' && (
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Paid Online
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900 mt-2">{b.serviceTitle}</h3>
                  <p className="text-sm text-teal-700 font-semibold">Worker: {b.workerName}</p>
                </div>

                <div className="text-left sm:text-right">
                  <div className="text-xl font-extrabold text-slate-900">
                    {formatCurrency(b.totalAmount)}
                  </div>
                  <div className="text-xs text-slate-500 flex sm:justify-end items-center gap-1 mt-0.5 uppercase">
                    <CreditCard className="w-3.5 h-3.5" /> {b.paymentMethod}
                    {b.transactionId ? ` · ${b.transactionId}` : ''}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 pt-3 border-t border-slate-100">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>
                    {b.scheduledDate} at <strong>{b.scheduledTime}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  <span className="truncate">{b.address}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <div className="text-xs text-slate-500">
                  {b.rated ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      You rated {b.rating}.0 — "{b.reviewComment}"
                    </span>
                  ) : b.status === 'completed' ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                      Work completed — please rate & review {b.workerName}!
                    </span>
                  ) : b.notes ? (
                    <span>Note: {b.notes}</span>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(b.status === 'accepted' || b.status === 'in_progress') && b.paymentStatus === 'pending' && (
                    <button
                      onClick={() => onPayBooking(b.id, 'upi')}
                      className="px-3.5 py-1.5 rounded-lg text-xs font-extrabold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm flex items-center gap-1"
                    >
                      <CreditCard className="w-3.5 h-3.5" /> Confirm & Pay (₹0 Launch Offer)
                    </button>
                  )}
                  <button
                    onClick={() => onOpenChat(b)}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 flex items-center gap-1"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> Chat
                  </button>
                  <button
                    onClick={() => openBookingReceipt(b)}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" /> Receipt / PDF
                  </button>
                  {b.status === 'pending' && (
                    <button
                      onClick={() => onCancelBooking(b.id)}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 flex items-center gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Cancel
                    </button>
                  )}
                  {b.status === 'completed' && !b.rated && (
                    <button
                      onClick={() => setRatingBookingId(b.id)}
                      className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white flex items-center gap-1"
                    >
                      <Star className="w-3.5 h-3.5 fill-white" /> Rate Worker
                    </button>
                  )}
                </div>
              </div>

              {/* Inline Review Form */}
              {ratingBookingId === b.id && (
                <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-900">Rate {b.workerName}</span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRatingValue(star)}
                          className="p-0.5"
                        >
                          <Star
                            className={`w-5 h-5 ${
                              star <= ratingValue
                                ? 'text-amber-500 fill-amber-500'
                                : 'text-slate-300'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="Share how the work went..."
                    className="w-full px-3 py-2 rounded-lg border border-amber-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/40"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setRatingBookingId(null)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-white"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => submitReview(b.id)}
                      className="px-4 py-1.5 rounded-lg text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white"
                    >
                      Submit Review
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
