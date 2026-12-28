import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { AppData, Booking, Category, Customer, Worker } from '../types';

const UPLOAD_BUCKET = 'kelsasetu-uploads';

export { isSupabaseConfigured };

function toDbCategory(c: Category) {
  return {
    id: c.id,
    name: c.name,
    kannada_name: c.kannadaName,
    description: c.description,
    icon: c.icon,
    base_rate: c.baseRate,
    active: c.active,
  };
}

function fromDbCategory(r: Record<string, any>): Category {
  return {
    id: r.id,
    name: r.name,
    kannadaName: r.kannada_name,
    description: r.description,
    icon: r.icon,
    baseRate: r.base_rate,
    active: r.active,
  };
}

function toDbWorker(w: Worker) {
  return {
    id: w.id,
    name: w.name,
    phone: w.phone,
    email: w.email,
    password: w.password,
    category_id: w.categoryId,
    custom_service_name: w.customServiceName ?? null,
    location: w.location,
    city: w.city,
    lat: w.lat ?? null,
    lng: w.lng ?? null,
    current_address: w.currentAddress ?? null,
    permanent_address: w.permanentAddress ?? null,
    photo_url: w.photoUrl ?? null,
    aadhaar_number: w.aadhaarNumber ?? null,
    aadhaar_image_url: w.aadhaarImageUrl ?? null,
    experience_years: w.experienceYears,
    base_rate: w.baseRate,
    bio: w.bio,
    skills: w.skills,
    is_active: w.isActive,
    is_verified: w.isVerified,
    is_suspended: w.isSuspended,
    rating: w.rating,
    review_count: w.reviewCount,
    completed_jobs: w.completedJobs,
    joined_date: w.joinedDate,
    availability_hours: w.availabilityHours,
    avatar_bg: w.avatarBg,
    portfolio: w.portfolio,
    reviews: w.reviews,
  };
}

function fromDbWorker(r: Record<string, any>): Worker {
  return {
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
}

function toDbCustomer(c: Customer) {
  return {
    id: c.id,
    name: c.name,
    phone: c.phone,
    email: c.email,
    password: c.password,
    location: c.location,
    city: c.city,
    joined_date: c.joinedDate,
  };
}

function fromDbCustomer(r: Record<string, any>): Customer {
  return {
    id: r.id,
    name: r.name,
    phone: r.phone,
    email: r.email,
    password: r.password,
    location: r.location,
    city: r.city,
    joinedDate: r.joined_date,
  };
}

function toDbBooking(b: Booking) {
  return {
    id: b.id,
    customer_id: b.customerId,
    customer_name: b.customerName,
    customer_phone: b.customerPhone,
    worker_id: b.workerId,
    worker_name: b.workerName,
    category_id: b.categoryId,
    service_title: b.serviceTitle,
    address: b.address,
    location: b.location,
    scheduled_date: b.scheduledDate,
    scheduled_time: b.scheduledTime,
    notes: b.notes,
    base_amount: b.baseAmount,
    platform_fee: b.platformFee,
    total_amount: b.totalAmount,
    payment_method: b.paymentMethod,
    payment_status: b.paymentStatus,
    transaction_id: b.transactionId ?? null,
    status: b.status,
    rated: Boolean(b.rated),
    rating: b.rating ?? null,
    review_comment: b.reviewComment ?? null,
    created_at: b.createdAt,
  };
}

function fromDbBooking(r: Record<string, any>): Booking {
  return {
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
}

/**
 * Loads all collections from Supabase if configured.
 * If the tables are empty on first run, seeds them from localData.
 */
export async function fetchFromSupabase(seedFallback: AppData): Promise<Partial<AppData> | null> {
  if (!supabase) return null;
  try {
    const [catRes, wrkRes, cusRes, bkgRes] = await Promise.all([
      supabase.from('categories').select('*'),
      supabase.from('workers').select('*'),
      supabase.from('customers').select('*'),
      supabase.from('bookings').select('*').order('created_at', { ascending: false }),
    ]);

    if (catRes.error || wrkRes.error || cusRes.error || bkgRes.error) {
      return null;
    }

    if ((catRes.data?.length ?? 0) === 0 && seedFallback.categories.length > 0) {
      await supabase.from('categories').upsert(seedFallback.categories.map(toDbCategory));
      await supabase.from('workers').upsert(seedFallback.workers.map(toDbWorker));
      await supabase.from('customers').upsert(seedFallback.customers.map(toDbCustomer));
      await supabase.from('bookings').upsert(seedFallback.bookings.map(toDbBooking));
      return {
        categories: seedFallback.categories,
        workers: seedFallback.workers,
        customers: seedFallback.customers,
        bookings: seedFallback.bookings,
      };
    }

    return {
      categories: (catRes.data ?? []).map(fromDbCategory),
      workers: (wrkRes.data ?? []).map(fromDbWorker),
      customers: (cusRes.data ?? []).map(fromDbCustomer),
      bookings: (bkgRes.data ?? []).map(fromDbBooking),
    };
  } catch {
    return null;
  }
}

export async function syncWorkerToCloud(worker: Worker): Promise<void> {
  if (!supabase) return;
  await supabase.from('workers').upsert(toDbWorker(worker));
}

export async function deleteWorkerFromCloud(
  workerId: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: true };
  try {
    const { error } = await supabase.from('workers').delete().eq('id', workerId);
    if (error) {
      console.error('deleteWorkerFromCloud failed:', error);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err: any) {
    console.error('deleteWorkerFromCloud exception:', err);
    return { ok: false, error: err?.message || 'Failed to delete worker' };
  }
}

export async function syncCustomerToCloud(customer: Customer): Promise<void> {
  if (!supabase) return;
  await supabase.from('customers').upsert(toDbCustomer(customer));
}

export async function syncBookingToCloud(
  booking: Booking
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: true };
  try {
    const { error } = await supabase.from('bookings').upsert(toDbBooking(booking), {
      onConflict: 'id',
    });
    if (error) {
      console.error('syncBookingToCloud failed:', error);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err: any) {
    console.error('syncBookingToCloud exception:', err);
    return { ok: false, error: err?.message || 'Failed to sync booking' };
  }
}

export async function syncCategoryToCloud(category: Category): Promise<void> {
  if (!supabase) return;
  await supabase.from('categories').upsert(toDbCategory(category));
}

/**
 * Uploads an image File to Supabase Storage (if configured) and returns its public URL.
 * Returns null if Supabase is not configured (caller falls back to compressed data URL).
 */
export async function uploadImageToCloud(
  folder: 'profiles' | 'aadhaar' | 'services',
  file: File
): Promise<string | null> {
  if (!supabase) return null;
  try {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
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
