import React from 'react';
import {
  X,
  BadgeCheck,
  MapPin,
  Star,
  Briefcase,
  Clock,
  Phone,
  CheckCircle2,
  Image as ImageIcon,
  MessageSquare,
  ExternalLink,
  MessageCircle,
} from 'lucide-react';
import type { Category, Worker } from '../types';
import { formatCurrency } from '../data/store';
import { getOpenStreetMapEmbedUrl, LOCALITY_COORDS } from '../utils/geo';

interface WorkerProfileModalProps {
  worker: Worker | null;
  category?: Category;
  onClose: () => void;
  onBook: (worker: Worker) => void;
  onPreBookChat: (worker: Worker) => void;
}

export const WorkerProfileModal: React.FC<WorkerProfileModalProps> = ({
  worker,
  category,
  onClose,
  onBook,
  onPreBookChat,
}) => {
  if (!worker) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-slide-up border border-slate-200">
        {/* Banner Header */}
        <div className={`relative bg-gradient-to-r ${worker.avatarBg} text-white px-6 py-6`}>
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-xl bg-black/20 hover:bg-black/35 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-18 h-18 rounded-2xl bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center font-extrabold text-2xl shrink-0 overflow-hidden">
              {worker.photoUrl ? (
                <img
                  src={worker.photoUrl}
                  alt={worker.name}
                  className="w-full h-full object-cover"
                />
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
                <h2 className="text-2xl font-extrabold">{worker.name}</h2>
                {worker.isVerified && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/20 text-xs font-bold">
                    <BadgeCheck className="w-3.5 h-3.5" /> Verified
                  </span>
                )}
              </div>
              <div className="text-sm text-white/90 font-medium mt-0.5">
                {worker.customServiceName
                  ? `${worker.customServiceName} (${category?.name || 'Other'})`
                  : `${category?.name || 'Service'} (${category?.kannadaName || ''})`}{' '}
                · {worker.experienceYears} years experience
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs font-semibold">
                <span
                  className={`px-2.5 py-1 rounded-full flex items-center gap-1.5 ${
                    worker.isActive ? 'bg-emerald-500 text-white' : 'bg-slate-900/50 text-slate-200'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-white" />
                  {worker.isActive ? 'Active Now' : 'Currently Offline'}
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> {worker.location}, {worker.city}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> {worker.availabilityHours}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Quick Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-center">
              <div className="flex items-center justify-center gap-1 text-lg font-extrabold text-slate-900">
                <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                {worker.rating.toFixed(1)}
              </div>
              <div className="text-[11px] font-medium text-slate-500 mt-0.5">
                {worker.reviewCount} Reviews
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-center">
              <div className="flex items-center justify-center gap-1 text-lg font-extrabold text-slate-900">
                <Briefcase className="w-4 h-4 text-teal-600" />
                {worker.completedJobs}
              </div>
              <div className="text-[11px] font-medium text-slate-500 mt-0.5">Jobs Done</div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-center">
              <div className="text-lg font-extrabold text-teal-700">
                {formatCurrency(worker.baseRate)}
              </div>
              <div className="text-[11px] font-medium text-slate-500 mt-0.5">Starting Visit</div>
            </div>
          </div>

          {/* About & Skills */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-2">About & Expertise</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{worker.bio}</p>
            <div className="flex flex-wrap gap-2 mt-3">
              {worker.skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-50 text-teal-800 border border-teal-100 text-xs font-semibold"
                >
                  <CheckCircle2 className="w-3 h-3" /> {skill}
                </span>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
              <Phone className="w-3.5 h-3.5 text-teal-600" />
              Contact: <span className="font-semibold text-slate-700">+91 {worker.phone}</span> (also shared after booking)
            </div>
          </div>

          {/* Live Location Map (OpenStreetMap — Free) */}
          {(() => {
            const coords =
              worker.lat && worker.lng
                ? { lat: worker.lat, lng: worker.lng }
                : LOCALITY_COORDS[worker.location];
            if (!coords) return null;
            return (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-teal-600" />
                    Service Location ({worker.location})
                    {worker.lat && worker.lng && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Live GPS
                      </span>
                    )}
                  </h3>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-bold text-teal-700 hover:underline flex items-center gap-1"
                  >
                    Directions <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <div className="rounded-xl overflow-hidden border border-slate-200 h-44 bg-slate-100">
                  <iframe
                    title={`${worker.name} location`}
                    src={getOpenStreetMapEmbedUrl(coords.lat, coords.lng)}
                    className="w-full h-full border-0"
                    loading="lazy"
                  />
                </div>
              </div>
            );
          })()}

          {/* Portfolio / Completed Work */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-teal-600" />
                Completed Work & Services ({worker.portfolio.length})
              </h3>
            </div>
            {worker.portfolio.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-xs text-slate-500">
                No portfolio projects added yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {worker.portfolio.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 overflow-hidden bg-white shadow-xs"
                  >
                    {item.imageUrl ? (
                      <div className="relative h-32 bg-slate-100">
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/55 text-white text-[10px] font-bold">
                          {item.category}
                        </span>
                        <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/60 text-white text-xs font-extrabold">
                          {formatCurrency(item.price)}
                        </span>
                      </div>
                    ) : (
                      <div
                        className={`h-24 bg-gradient-to-br ${item.accentGradient} p-3 flex flex-col justify-between text-white`}
                      >
                        <span className="self-start px-2 py-0.5 rounded-md bg-black/25 text-[10px] font-bold">
                          {item.category}
                        </span>
                        <div className="text-sm font-extrabold">{formatCurrency(item.price)}</div>
                      </div>
                    )}
                    <div className="p-3">
                      <h4 className="font-bold text-slate-900 text-sm">{item.title}</h4>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">{item.description}</p>
                      <div className="text-[10px] text-slate-400 mt-2 font-medium">
                        Completed on {item.completedDate}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Customer Reviews */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5 mb-3">
              <MessageSquare className="w-4 h-4 text-teal-600" />
              Customer Reviews ({worker.reviews.length})
            </h3>
            {worker.reviews.length === 0 ? (
              <div className="text-xs text-slate-500 bg-slate-50 rounded-xl p-4">
                Be the first to review {worker.name} after your booking!
              </div>
            ) : (
              <div className="space-y-2.5">
                {worker.reviews.map((rev) => (
                  <div key={rev.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800 text-xs">{rev.customerName}</span>
                      <span className="flex items-center gap-1 text-xs font-bold text-amber-600">
                        <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                        {rev.rating}.0
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{rev.comment}</p>
                    <div className="text-[10px] text-slate-400 mt-1.5">{rev.date}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold text-slate-500">Base visit charge</div>
            <div className="text-xl font-extrabold text-slate-900">
              {formatCurrency(worker.baseRate)}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onPreBookChat(worker)}
              className="px-4 py-3 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-all"
            >
              <MessageCircle className="w-4 h-4" />
              Chat First
            </button>
            <button
              onClick={() => onBook(worker)}
              className="px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-indigo-600/25 transition-all"
            >
              {worker.isActive ? 'Book & Pay' : 'Schedule'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
