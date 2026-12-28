import type { AppData, Session } from '../types';
import { SEED_DATA } from './seed';

const STORAGE_KEY = 'kelsasetu_app_data_v3';
const SESSION_KEY = 'kelsasetu_session_v1';

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Session;
    if (parsed && parsed.role && parsed.userId) return parsed;
    return null;
  } catch {
    return null;
  }
}

export function saveSession(session: Session | null): void {
  const serialized = session ? JSON.stringify(session) : null;
  try {
    if (serialized) localStorage.setItem(SESSION_KEY, serialized);
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore localStorage quota errors
  }
  try {
    if (serialized) sessionStorage.setItem(SESSION_KEY, serialized);
    else sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore sessionStorage errors
  }
}

export function loadData(): AppData {
  const savedSession = loadSession();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = structuredClone(SEED_DATA);
      fresh.session = savedSession;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      } catch {
        // ignore quota errors
      }
      return fresh;
    }
    const parsed = JSON.parse(raw) as AppData;
    if (!parsed.categories || !parsed.workers || !parsed.bookings) {
      throw new Error('Invalid state shape');
    }
    // Dedicated session key always takes precedence so quota errors on photos never log users out
    parsed.session = savedSession ?? parsed.session ?? null;
    return parsed;
  } catch {
    const fresh = structuredClone(SEED_DATA);
    fresh.session = savedSession;
    return fresh;
  }
}

export function saveData(data: AppData): void {
  // Always persist session separately in a tiny key (~60 bytes) so large base64 photos
  // can never cause QuotaExceededError to wipe out the logged-in user/admin session.
  saveSession(data.session);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors gracefully — session is already safely saved above
  }
}

export function resetData(): AppData {
  const fresh = structuredClone(SEED_DATA);
  saveSession(null);
  saveData(fresh);
  return fresh;
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function generateBookingCode(): string {
  return `KS-${Math.floor(1050 + Math.random() * 8900)}`;
}

export function generateTxnId(method: string): string {
  const prefix =
    method === 'upi' ? 'UPI' : method === 'card' ? 'CRD' : method === 'netbanking' ? 'NBK' : 'CSH';
  return `${prefix}${Math.floor(1000000000 + Math.random() * 8999999999)}`;
}

export function formatCurrency(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}
