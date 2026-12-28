import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Send,
  Mic,
  Square,
  Image as ImageIcon,
  Video,
  MessageCircle,
  Loader2,
  Phone,
  PhoneCall,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import type { Booking, ChatMediaType, ChatMessage, UserRole } from '../types';
import { generateId } from '../data/store';
import { syncBookingToCloud } from '../data/supabaseSync';
import { supabase } from '../lib/supabase';
import { compressImageToDataUrl } from '../utils/image';

const CHAT_STORAGE_PREFIX = 'kelsasetu_chat_';
const UPLOAD_BUCKET = 'kelsasetu-uploads';

interface BookingChatModalProps {
  booking: Booking | null;
  workerPhone?: string;
  senderRole: UserRole;
  senderName: string;
  onClose: () => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

function loadLocalMessages(bookingId: string): ChatMessage[] {
  try {
    const raw = localStorage.getItem(`${CHAT_STORAGE_PREFIX}${bookingId}`);
    return raw ? (JSON.parse(raw) as ChatMessage[]) : [];
  } catch {
    return [];
  }
}

function saveLocalMessages(bookingId: string, list: ChatMessage[]): void {
  try {
    localStorage.setItem(`${CHAT_STORAGE_PREFIX}${bookingId}`, JSON.stringify(list));
  } catch {
    // ignore quota errors
  }
}

async function uploadChatMedia(file: File | Blob, ext: string): Promise<string | null> {
  if (!supabase) return null;
  try {
    const path = `chat/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from(UPLOAD_BUCKET).upload(path, file, {
      cacheControl: '3600',
      upsert: false,
    });
    if (error) return null;
    const { data } = supabase.storage.from(UPLOAD_BUCKET).getPublicUrl(path);
    return data.publicUrl || null;
  } catch {
    return null;
  }
}

export const BookingChatModal: React.FC<BookingChatModalProps> = ({
  booking,
  workerPhone,
  senderRole,
  senderName,
  onClose,
  onToast,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const bookingId = booking?.id ?? null;
  const bookingRef = useRef<Booking | null>(booking);
  bookingRef.current = booking;

  useEffect(() => {
    if (!bookingId) return;
    setMessages(loadLocalMessages(bookingId));

    const storageKey = `${CHAT_STORAGE_PREFIX}${bookingId}`;
    const handleStorage = (e: StorageEvent) => {
      if (e.key === storageKey && e.newValue) {
        try {
          setMessages(JSON.parse(e.newValue) as ChatMessage[]);
        } catch {
          // ignore malformed storage value
        }
      }
    };
    window.addEventListener('storage', handleStorage);

    if (!supabase) {
      return () => {
        window.removeEventListener('storage', handleStorage);
      };
    }

    const client = supabase;
    let active = true;

    const mapRow = (r: any): ChatMessage => ({
      id: r.id,
      bookingId: r.booking_id,
      senderRole: r.sender_role,
      senderName: r.sender_name,
      text: r.text ?? '',
      mediaType: r.media_type,
      mediaUrl: r.media_url ?? undefined,
      createdAt: r.created_at,
    });

    const mergeMessages = (prev: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] => {
      const byId = new Map<string, ChatMessage>();
      for (const m of prev) byId.set(m.id, m);
      for (const m of incoming) byId.set(m.id, m);
      return Array.from(byId.values()).sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
    };

    const fetchMessages = async () => {
      const { data, error } = await client
        .from('messages')
        .select('*')
        .eq('booking_id', bookingId)
        .order('created_at', { ascending: true });
      if (!active) return;
      if (error) {
        console.error('Failed to fetch chat messages:', error);
        return;
      }
      if (data) {
        const mapped = data.map(mapRow);
        setMessages((prev) => {
          const merged = mapped.length === 0 && prev.length > 0 ? prev : mergeMessages(prev, mapped);
          saveLocalMessages(bookingId, merged);
          return merged;
        });
      }
    };

    void fetchMessages();

    // Realtime subscription for instant cross-device delivery
    const channel = client
      .channel(`chat-${bookingId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `booking_id=eq.${bookingId}`,
        },
        (payload: any) => {
          const r = payload.new;
          if (!r || !r.id) return;
          const incoming = mapRow(r);
          setMessages((prev) => {
            if (prev.some((m) => m.id === incoming.id)) return prev;
            const next = mergeMessages(prev, [incoming]);
            saveLocalMessages(bookingId, next);
            return next;
          });
        }
      )
      .subscribe();

    // Fallback polling in case Realtime is interrupted or not enabled on table
    const pollId = window.setInterval(() => {
      void fetchMessages();
    }, 3000);

    return () => {
      active = false;
      window.removeEventListener('storage', handleStorage);
      window.clearInterval(pollId);
      void client.removeChannel(channel);
    };
  }, [bookingId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!booking) return null;

  const pushMessage = async (msgText: string, mediaType: ChatMediaType, mediaUrl?: string) => {
    const newMsg: ChatMessage = {
      id: generateId('msg'),
      bookingId: booking.id,
      senderRole,
      senderName,
      text: msgText,
      mediaType,
      mediaUrl,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => {
      const next = [...prev, newMsg];
      saveLocalMessages(booking.id, next);
      return next;
    });
    if (supabase) {
      const row = {
        id: newMsg.id,
        booking_id: newMsg.bookingId,
        sender_role: newMsg.senderRole,
        sender_name: newMsg.senderName,
        text: newMsg.text,
        media_type: newMsg.mediaType,
        media_url: newMsg.mediaUrl ?? null,
        created_at: newMsg.createdAt,
      };
      let { error } = await supabase.from('messages').insert(row);

      // If parent booking row is missing in Supabase (e.g., pre-book inquiry or sync race),
      // upsert the booking first and retry inserting the message.
      if (error && (error.code === '23503' || error.message.toLowerCase().includes('foreign key'))) {
        const currentBooking = bookingRef.current || booking;
        const syncRes = await syncBookingToCloud(currentBooking);
        if (syncRes.ok) {
          const retry = await supabase.from('messages').insert(row);
          error = retry.error;
        }
      }

      if (error) {
        console.error('Failed to save chat message to cloud:', error);
        onToast('error', `Message sync failed: ${error.message}`);
      }
    }
  };

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    await pushMessage(text.trim(), 'text');
    setText('');
    setSending(false);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSending(true);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const cloudUrl = await uploadChatMedia(file, ext);
      const finalUrl = cloudUrl || (await compressImageToDataUrl(file, 640, 0.72));
      await pushMessage('Photo', 'image', finalUrl);
      onToast('success', 'Photo sent!');
    } catch {
      onToast('error', 'Failed to send photo.');
    }
    setSending(false);
    e.target.value = '';
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      onToast('error', 'Please choose a short video under 20 MB.');
      return;
    }
    setSending(true);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'mp4';
      const cloudUrl = await uploadChatMedia(file, ext);
      if (supabase && !cloudUrl) {
        onToast('error', 'Video upload failed. Check Supabase storage bucket permissions.');
        setSending(false);
        e.target.value = '';
        return;
      }
      const finalUrl = cloudUrl || URL.createObjectURL(file);
      await pushMessage('Video', 'video', finalUrl);
      onToast('success', cloudUrl ? 'Video sent!' : 'Video attached locally.');
    } catch {
      onToast('error', 'Failed to send video.');
    }
    setSending(false);
    e.target.value = '';
  };

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      onToast('error', 'Voice recording is not supported on this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setSending(true);
        const cloudUrl = await uploadChatMedia(blob, 'webm');
        if (supabase && !cloudUrl) {
          onToast('error', 'Voice note upload failed. Check Supabase storage bucket permissions.');
          setSending(false);
          return;
        }
        const finalUrl = cloudUrl || URL.createObjectURL(blob);
        await pushMessage('Voice message', 'audio', finalUrl);
        setSending(false);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecordSeconds(0);
      timerRef.current = window.setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    } catch {
      onToast('error', 'Please allow microphone permission to record voice.');
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  const otherPerson = senderRole === 'worker' ? booking.customerName : booking.workerName;
  const callIsAccepted = messages.some((m) => m.mediaType === 'call_accepted');
  const hasPendingCallReq =
    messages.some((m) => m.mediaType === 'call_request') &&
    !callIsAccepted &&
    !messages.some((m) => m.mediaType === 'call_declined');

  const handleRequestCall = async () => {
    await pushMessage('Requested a phone call to confirm the problem.', 'call_request');
    onToast('info', 'Call request sent to customer!');
  };

  const handleAcceptCall = async () => {
    await pushMessage('Call request accepted. Worker can now call you.', 'call_accepted');
    onToast('success', 'Call request accepted!');
  };

  const handleDeclineCall = async () => {
    await pushMessage('Prefer chat only for now.', 'call_declined');
    onToast('info', 'Declined — continuing in chat.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/65 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg h-[82vh] max-h-[680px] flex flex-col overflow-hidden border border-slate-200 animate-slide-up">
        {/* Header */}
        <div className="px-4 py-3.5 bg-gradient-to-r from-indigo-600 to-teal-600 text-white flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center shrink-0">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-extrabold text-sm truncate">{otherPerson}</div>
              <div className="text-[11px] text-white/85 truncate">
                {booking.id} · {booking.serviceTitle}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Customer can always tap Call Worker (no number displayed) */}
            {senderRole !== 'worker' && workerPhone && (
              <a
                href={`tel:+91${workerPhone.replace(/\D/g, '')}`}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-bold flex items-center gap-1 transition-colors"
                title="Call worker"
              >
                <Phone className="w-3.5 h-3.5" /> Call
              </a>
            )}

            {/* Worker gets Request Call -> unlocks Call Customer ONLY after Customer accepts */}
            {senderRole === 'worker' && (
              callIsAccepted && booking.customerPhone ? (
                <a
                  href={`tel:+91${booking.customerPhone.replace(/\D/g, '')}`}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-bold flex items-center gap-1 transition-colors"
                >
                  <PhoneCall className="w-3.5 h-3.5" /> Call Now
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handleRequestCall}
                  disabled={hasPendingCallReq}
                  className="px-2.5 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" /> {hasPendingCallReq ? 'Requested' : 'Call Request'}
                </button>
              )
            )}

            <button
              onClick={onClose}
              className="p-2 rounded-lg text-white/80 hover:bg-white/15 hover:text-white"
              aria-label="Close chat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
          {messages.length === 0 ? (
            <div className="text-center text-xs text-slate-500 mt-10 px-4">
              Send a message, <strong>voice note</strong>, <strong>photo</strong>, or{' '}
              <strong>short video</strong> to explain the work problem clearly!
            </div>
          ) : (
            messages.map((m) => {
              const isMine = m.senderRole === senderRole;
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 shadow-xs text-sm ${
                      isMine
                        ? 'bg-indigo-600 text-white rounded-br-sm'
                        : 'bg-white text-slate-900 border border-slate-200 rounded-bl-sm'
                    }`}
                  >
                    <div
                      className={`text-[10px] font-bold mb-1 ${
                        isMine ? 'text-indigo-100' : 'text-teal-700'
                      }`}
                    >
                      {m.senderName}
                    </div>

                    {m.mediaType === 'image' && m.mediaUrl && (
                      <img
                        src={m.mediaUrl}
                        alt="Shared problem"
                        className="rounded-xl max-h-56 w-auto object-cover mb-1"
                      />
                    )}

                    {m.mediaType === 'video' && m.mediaUrl && (
                      <video
                        src={m.mediaUrl}
                        controls
                        className="rounded-xl max-h-56 w-full mb-1 bg-black"
                      />
                    )}

                    {m.mediaType === 'audio' && m.mediaUrl && (
                      <audio src={m.mediaUrl} controls className="w-56 max-w-full h-9 mb-1" />
                    )}

                    {m.mediaType === 'call_request' && (
                      <div className="space-y-2 py-0.5">
                        <div className="flex items-center gap-1.5 font-bold text-xs">
                          <PhoneCall className="w-4 h-4 shrink-0" />
                          <span>Call Request</span>
                        </div>
                        <p className="text-xs opacity-90">{m.text}</p>
                        {senderRole !== 'worker' && !callIsAccepted && (
                          <div className="flex gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={handleAcceptCall}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Accept Call
                            </button>
                            <button
                              type="button"
                              onClick={handleDeclineCall}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 text-[11px] font-bold flex items-center gap-1"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Chat Only
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {m.mediaType === 'call_accepted' && (
                      <div className="flex items-center gap-1.5 font-bold text-xs">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>Call Accepted — Worker can now call</span>
                      </div>
                    )}

                    {m.mediaType === 'call_declined' && (
                      <div className="flex items-center gap-1.5 font-bold text-xs">
                        <XCircle className="w-4 h-4 shrink-0" />
                        <span>Chat only requested</span>
                      </div>
                    )}

                    {m.mediaType === 'text' && <p className="leading-relaxed whitespace-pre-wrap">{m.text}</p>}

                    <div
                      className={`text-[10px] mt-1 text-right ${
                        isMine ? 'text-indigo-200' : 'text-slate-400'
                      }`}
                    >
                      {new Date(m.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Composer */}
        <div className="p-3 border-t border-slate-200 bg-white">
          {recording ? (
            <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200">
              <div className="flex items-center gap-2 text-rose-700 text-xs font-bold">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-pulse" />
                Recording voice... {recordSeconds}s
              </div>
              <button
                onClick={stopRecording}
                className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1"
              >
                <Square className="w-3 h-3 fill-white" /> Stop & Send
              </button>
            </div>
          ) : (
            <form onSubmit={handleSendText} className="flex items-center gap-1.5">
              <label
                className="p-2.5 rounded-xl bg-slate-100 hover:bg-teal-50 text-slate-600 hover:text-teal-700 cursor-pointer shrink-0"
                title="Send photo"
              >
                <ImageIcon className="w-4 h-4" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoUpload}
                />
              </label>
              <label
                className="p-2.5 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 cursor-pointer shrink-0"
                title="Send short video"
              >
                <Video className="w-4 h-4" />
                <input
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={handleVideoUpload}
                />
              </label>
              <button
                type="button"
                onClick={startRecording}
                className="p-2.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 shrink-0"
                title="Record voice message"
              >
                <Mic className="w-4 h-4" />
              </button>
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type message..."
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
              <button
                type="submit"
                disabled={sending || !text.trim()}
                className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white shrink-0"
                aria-label="Send message"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
