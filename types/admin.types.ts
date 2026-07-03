import { Booking } from './booking.types';

export interface DashboardStats {
  users: {
    total: number;
    newToday: number;
  };
  turfs: {
    total: number;
    active: number;
    inactive: number;
  };
  bookings: {
    total: number;
    today: number;
    thisMonth: number;
    pending: number;
    cancelled: number;
  };
  revenue: {
    total: number;
    today: number;
    thisMonth: number;
  };
}

export interface RevenueAnalytics {
  label: string;
  revenue: number;
  bookings: number;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'USER' | 'ADMIN';
  isVerified: boolean;
  createdAt: string;
  _count?: {
    bookings: number;
  };
}

export interface PaginatedUsers {
  data: AdminUser[];
  total: number;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface PaginatedBookings {
  data: Booking[];
  total: number;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface TurfAnalytics {
  bookings: {
    total: number;
    completed: number;
    cancelled: number;
    completionRate: string;
  };
  revenue: {
    total: number;
  };
  rating: {
    average: string;
    total: number;
  };
  popularSlots: {
    slotId: string;
    _count: {
      slotId: number;
    };
  }[];
}

export interface PaymentReport {
  summary: {
    totalPaid: number;
    totalFailed: number;
    totalRefunded: number;
    totalAmount: number;
    successRate: string;
  };
  recentPayments: {
    id: string;
    bookingId: string;
    amount: string;
    currency: string;
    status: string;
    stripePaymentIntentId?: string;
    paidAt?: string;
    createdAt: string;
    booking?: {
      user?: {
        name: string;
        phone?: string;
      };
      turf?: {
        name: string;
      };
    };
  }[];
}

export interface AuditLog {
  id: string;
  adminId: string;
  action: string;
  targetId?: string;
  targetType?: string;
  details?: Record<string, unknown>;
  createdAt: string;
  admin?: {
    name: string;
    email: string;
  };
}

export interface PaginatedAuditLogs {
  data: AuditLog[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
