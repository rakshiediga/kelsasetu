export type UserRole = 'customer' | 'worker' | 'admin';

export interface Category {
  id: string;
  name: string;
  kannadaName: string;
  description: string;
  icon: string; // lucide icon key
  baseRate: number;
  active: boolean;
}

export interface PortfolioItem {
  id: string;
  title: string;
  description: string;
  price: number;
  category: string;
  completedDate: string;
  accentGradient: string;
  imageUrl?: string;
}

export interface Review {
  id: string;
  customerName: string;
  rating: number;
  comment: string;
  date: string;
}

export interface Worker {
  id: string;
  name: string;
  phone: string;
  email: string;
  password: string;
  categoryId: string;
  customServiceName?: string; // Used when worker selects "Other" and enters work manually
  location: string;
  city: string;
  lat?: number;
  lng?: number;
  currentAddress?: string;
  permanentAddress?: string;
  photoUrl?: string;
  aadhaarNumber?: string;
  aadhaarImageUrl?: string;
  experienceYears: number;
  baseRate: number; // ₹ per visit
  bio: string;
  skills: string[];
  isActive: boolean; // Live toggle by worker anytime
  isVerified: boolean; // Controlled by admin
  isSuspended: boolean; // Controlled by admin
  rating: number;
  reviewCount: number;
  completedJobs: number;
  joinedDate: string;
  availabilityHours: string;
  avatarBg: string;
  portfolio: PortfolioItem[];
  reviews: Review[];
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  password: string;
  location: string;
  city: string;
  joinedDate: string;
}

export type BookingStatus = 'pending' | 'in_review' | 'accepted' | 'in_progress' | 'completed' | 'cancelled';
export type PaymentMethod = 'upi' | 'card' | 'netbanking' | 'cash';
export type PaymentStatus = 'paid' | 'pending' | 'refunded';

export interface Booking {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  workerId: string;
  workerName: string;
  categoryId: string;
  serviceTitle: string;
  address: string;
  location: string;
  scheduledDate: string;
  scheduledTime: string;
  notes: string;
  baseAmount: number;
  platformFee: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  transactionId?: string;
  status: BookingStatus;
  createdAt: string;
  rated?: boolean;
  rating?: number;
  reviewComment?: string;
}

export interface Session {
  role: UserRole;
  userId: string;
  name: string;
}

export type ChatMediaType = 'text' | 'image' | 'video' | 'audio' | 'call_request' | 'call_accepted' | 'call_declined';

export interface ChatMessage {
  id: string;
  bookingId: string;
  senderRole: UserRole;
  senderName: string;
  text: string;
  mediaType: ChatMediaType;
  mediaUrl?: string;
  createdAt: string;
}

export interface AppData {
  categories: Category[];
  workers: Worker[];
  customers: Customer[];
  bookings: Booking[];
  session: Session | null;
}
