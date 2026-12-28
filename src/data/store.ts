import type { AppData } from '../types';
import { SEED_DATA } from './seed';

const STORAGE_KEY = 'kelsasetu_app_data_v3';

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_DATA));
      return structuredClone(SEED_DATA);
    }
    const parsed = JSON.parse(raw) as AppData;
    if (!parsed.categories || !parsed.workers || !parsed.bookings) {
      throw new Error('Invalid state shape');
    }
    return parsed;
  } catch {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_DATA));
    return structuredClone(SEED_DATA);
  }
}

export function saveData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function resetData(): AppData {
  const fresh = structuredClone(SEED_DATA);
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
