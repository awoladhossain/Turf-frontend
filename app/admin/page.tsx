'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import gsap from 'gsap';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, Tooltip as RechartsTooltip, CartesianGrid } from 'recharts';
import {
  Users,
  Trophy,
  Calendar,
  DollarSign,
  Activity,
  ShieldAlert,
  Loader2,
  Sliders,
  ChevronRight,
  TrendingUp,
  Search,
  CheckCircle,
  AlertTriangle,
  FileText,
  ShieldCheck,
  UserCheck,
  UserX,
  UserPlus,
  RefreshCw,
  Ticket,
  Percent,
  Trash2,
  Edit,
  Plus,
  Settings,
  Database,
} from 'lucide-react';

import { useAuth } from '@/hooks/useAuth';
import adminService from '@/services/admin.service';
import turfService from '@/services/turf.service';
import couponService from '@/services/coupon.service';
import { useSpotlight } from '@/hooks/useSpotlight';
import { Button } from '@/components/ui/button';
import { formatSlotRange } from '@/lib/utils';
import Magnetic from '@/components/ui/Magnetic';

// --- CUSTOM RESIZE OBSERVER HOOK ---
function useContainerWidth() {
  const [width, setWidth] = useState(0);
  const observerRef = useRef<ResizeObserver | null>(null);

  const ref = useCallback((node: HTMLDivElement | null) => {
    if (observerRef.current) {
      observerRef.current.disconnect();
      observerRef.current = null;
    }

    if (node) {
      const updateWidth = () => {
        if (!node.isConnected) return;
        const w = node.getBoundingClientRect().width || node.offsetWidth;
        if (w > 0) {
          setWidth(w);
        } else {
          setTimeout(updateWidth, 50);
        }
      };

      updateWidth();

      const observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const w = entry.contentRect.width || entry.target.getBoundingClientRect().width;
          if (w > 0) {
            setWidth(w);
          }
        }
      });
      observer.observe(node);
      observerRef.current = observer;
    }
  }, []);

  return [ref, width] as const;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: {
    name: string;
    value: number;
    color?: string;
    payload?: Record<string, unknown>;
  }[];
  label?: string;
}

const CustomRevenueTooltip = ({ active, payload, label }: CustomTooltipProps) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-xl border border-slate-800/80 bg-[#070c19]/95 backdrop-blur-md p-3 text-xs shadow-2xl min-w-[130px] border-emerald-500/10">
        <div className="font-semibold text-slate-400 mb-1 text-[10px] uppercase tracking-wider">
          {label}
        </div>
        <div className="flex flex-col gap-1.5 mt-1.5 font-bold text-white">
          <div className="flex items-center gap-1.5">
            <div className="h-2 w-2 rounded-full bg-emerald-500" />
            <span className="text-slate-350">Revenue:</span>
            <span className="ml-auto text-emerald-400">৳{payload[0].value.toLocaleString()}</span>
          </div>
          {payload[1] && (
            <div className="flex items-center gap-1.5">
              <div className="h-2 w-2 rounded-full bg-indigo-500" />
              <span className="text-slate-350">Bookings:</span>
              <span className="ml-auto text-indigo-400">{payload[1].value}</span>
            </div>
          )}
        </div>
      </div>
    );
  }
  return null;
};

type TabType = 'overview' | 'users' | 'bookings' | 'turfs' | 'payments' | 'coupons' | 'audit-logs';

export default function AdminDashboardPage() {
  const router = useRouter();
  const { isAuthenticated, user, isFetchingMe } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('overview');

  const { containerRef: pageContainerRef, handleMouseMove } = useSpotlight();
  const orbitRef = useRef<HTMLDivElement>(null);

  const [revenuePeriod, setRevenuePeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [revenueChartRef, revenueChartWidth] = useContainerWidth();

  // Fetch Revenue Analytics
  const { data: revenueData, isLoading: isRevenueLoading } = useQuery({
    queryKey: ['admin-revenue-analytics', revenuePeriod],
    queryFn: () => adminService.getRevenueAnalytics(revenuePeriod),
    enabled: isAuthenticated && user?.role === 'ADMIN',
  });

  // TanStack Query: Fetch Dashboard Overview Stats
  const {
    data: stats,
    isLoading: isStatsLoading,
    refetch: refetchStats,
    isRefetching: isStatsRefetching,
  } = useQuery({
    queryKey: ['admin-dashboard-stats'],
    queryFn: () => adminService.getDashboardOverview(),
    enabled: isAuthenticated && user?.role === 'ADMIN',
  });

  const [usersPage, setUsersPage] = useState<number>(1);
  const [usersSearch, setUsersSearch] = useState<string>('');

  // Fetch Users
  const { data: usersData, isLoading: isUsersLoading } = useQuery({
    queryKey: ['admin-users', usersPage, usersSearch],
    queryFn: () => adminService.getAllUsers({ page: usersPage, limit: 10, search: usersSearch }),
    enabled: isAuthenticated && user?.role === 'ADMIN' && activeTab === 'users',
  });
  const queryClient = useQueryClient();

  // Mutation: Toggle User Verification Status
  const toggleStatusMutation = useMutation({
    mutationFn: (userId: string) => adminService.toggleUserStatus(userId),
    onSuccess: (updatedUser) => {
      toast.success(`Verification status of ${updatedUser.name} updated!`);
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-stats'] });
    },
    onError: (err: import('axios').AxiosError<import('@/types/api.types').ApiError>) => {
      toast.error(err?.response?.data?.message || 'Failed to update user status.');
    },
  });

  // Mutation: Promote User to ADMIN
  const promoteUserMutation = useMutation({
    mutationFn: (userId: string) => adminService.promoteUser(userId),
    onSuccess: (updatedUser) => {
      toast.success(`${updatedUser.name} has been promoted to Admin! 👑`);
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err: import('axios').AxiosError<import('@/types/api.types').ApiError>) => {
      toast.error(err?.response?.data?.message || 'Failed to promote user.');
    },
  });

  // Mutation: Demote User to USER
  const demoteUserMutation = useMutation({
    mutationFn: (userId: string) => adminService.demoteUser(userId),
    onSuccess: (updatedUser) => {
      toast.success(`${updatedUser.name} has been demoted to User.`);
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err: import('axios').AxiosError<import('@/types/api.types').ApiError>) => {
      toast.error(err?.response?.data?.message || 'Failed to demote user.');
    },
  });

  const [bookingsPage, setBookingsPage] = useState<number>(1);
  const [bookingsStatus, setBookingsStatus] = useState<string>('');

  // Fetch Bookings
  const { data: bookingsData, isLoading: isBookingsLoading } = useQuery({
    queryKey: ['admin-bookings', bookingsPage, bookingsStatus],
    queryFn: () =>
      adminService.getAllBookings({
        page: bookingsPage,
        limit: 10,
        status: bookingsStatus || undefined,
      }),
    enabled: isAuthenticated && user?.role === 'ADMIN' && activeTab === 'bookings',
  });

  // Mutation: Complete Booking manually
  const completeBookingMutation = useMutation({
    mutationFn: (bookingId: string) => adminService.completeBooking(bookingId),
    onSuccess: () => {
      toast.success(`Booking marked as COMPLETED!`);
      queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-stats'] });
    },
    onError: (err: import('axios').AxiosError<import('@/types/api.types').ApiError>) => {
      toast.error(err?.response?.data?.message || 'Failed to complete booking.');
    },
  });

  const [selectedAnalyticsTurfId, setSelectedAnalyticsTurfId] = useState<string>('');

  // Fetch list of all turfs for analytics dropdown
  const { data: turfsDropdownData } = useQuery({
    queryKey: ['admin-all-turfs-dropdown'],
    queryFn: () => turfService.getAllTurfs({ limit: 100 }),
    enabled: isAuthenticated && user?.role === 'ADMIN' && activeTab === 'turfs',
  });

  const activeAnalyticsTurfId = selectedAnalyticsTurfId || turfsDropdownData?.data?.[0]?.id || '';

  // Fetch Analytics for Selected Turf
  const { data: turfAnalytics, isLoading: isTurfAnalyticsLoading } = useQuery({
    queryKey: ['admin-turf-analytics', activeAnalyticsTurfId],
    queryFn: () => adminService.getTurfAnalytics(activeAnalyticsTurfId),
    enabled:
      isAuthenticated && user?.role === 'ADMIN' && activeTab === 'turfs' && !!activeAnalyticsTurfId,
  });
  // Fetch Payments Report
  const { data: paymentsReportData, isLoading: isPaymentsLoading } = useQuery({
    queryKey: ['admin-payments'],
    queryFn: () => adminService.getPaymentReport(),
    enabled: isAuthenticated && user?.role === 'ADMIN' && activeTab === 'payments',
  });

  const [logsPage, setLogsPage] = useState<number>(1);
  const [logsSearch, setLogsSearch] = useState<string>('');

  // Fetch Audit Logs
  const { data: logsData, isLoading: isLogsLoading } = useQuery({
    queryKey: ['admin-audit-logs', logsPage],
    queryFn: () => adminService.getAuditLogs({ page: logsPage, limit: 10 }),
    enabled: isAuthenticated && user?.role === 'ADMIN' && activeTab === 'audit-logs',
  });

  const [couponsPage, setCouponsPage] = useState<number>(1);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState<boolean>(false);
  const [selectedCoupon, setSelectedCoupon] = useState<
    import('@/types/coupon.types').Coupon | null
  >(null);

  // Create/Edit Form State
  const [formCode, setFormCode] = useState<string>('');
  const [formDescription, setFormDescription] = useState<string>('');
  const [formDiscountType, setFormDiscountType] = useState<'PERCENTAGE' | 'FIXED'>('PERCENTAGE');
  const [formDiscountValue, setFormDiscountValue] = useState<number>(0);
  const [formMinOrderAmount, setFormMinOrderAmount] = useState<number>(0);
  const [formMaxDiscountAmount, setFormMaxDiscountAmount] = useState<number>(0);
  const [formUsageLimit, setFormUsageLimit] = useState<string>('');
  const [formUserUsageLimit, setFormUserUsageLimit] = useState<number>(1);
  const [formValidFrom, setFormValidFrom] = useState<string>('');
  const [formValidUntil, setFormValidUntil] = useState<string>('');
  const [formIsActive, setFormIsActive] = useState<boolean>(true);

  const resetCouponForm = (coupon?: import('@/types/coupon.types').Coupon) => {
    if (coupon) {
      setFormCode(coupon.code);
      setFormDescription(coupon.description || '');
      setFormDiscountType(coupon.discountType);
      setFormDiscountValue(coupon.discountValue);
      setFormMinOrderAmount(coupon.minOrderAmount);
      setFormMaxDiscountAmount(coupon.maxDiscountAmount);
      setFormUsageLimit(coupon.usageLimit?.toString() || '');
      setFormUserUsageLimit(coupon.userUsageLimit);
      // Format validFrom and validUntil for datetime-local inputs (YYYY-MM-DDTHH:MM)
      const formatDateForInput = (isoString: string) => {
        try {
          const date = new Date(isoString);
          return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 16);
        } catch {
          return '';
        }
      };
      setFormValidFrom(formatDateForInput(coupon.validFrom));
      setFormValidUntil(formatDateForInput(coupon.validUntil));
      setFormIsActive(coupon.isActive);
    } else {
      setFormCode('');
      setFormDescription('');
      setFormDiscountType('PERCENTAGE');
      setFormDiscountValue(0);
      setFormMinOrderAmount(0);
      setFormMaxDiscountAmount(0);
      setFormUsageLimit('');
      setFormUserUsageLimit(1);
      // Set default validFrom to now and validUntil to 30 days later
      const now = new Date();
      const thirtyDaysLater = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      const formatDateForInput = (date: Date) => {
        return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
          .toISOString()
          .slice(0, 16);
      };
      setFormValidFrom(formatDateForInput(now));
      setFormValidUntil(formatDateForInput(thirtyDaysLater));
      setFormIsActive(true);
    }
  };

  // Fetch Coupons
  const { data: couponsData, isLoading: isCouponsLoading } = useQuery({
    queryKey: ['admin-coupons', couponsPage],
    queryFn: () => couponService.getAllCoupons({ page: couponsPage, limit: 10 }),
    enabled: isAuthenticated && user?.role === 'ADMIN' && activeTab === 'coupons',
  });

  // Toggle status
  const toggleCouponStatusMutation = useMutation({
    mutationFn: (couponId: string) => couponService.toggleCouponActive(couponId),
    onSuccess: (updatedCoupon) => {
      toast.success(`Coupon ${updatedCoupon.code} active status updated!`);
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
    },
    onError: (err: import('axios').AxiosError<import('@/types/api.types').ApiError>) => {
      toast.error(err?.response?.data?.message || 'Failed to update coupon status.');
    },
  });

  // Delete Coupon
  const deleteCouponMutation = useMutation({
    mutationFn: (couponId: string) => couponService.deleteCoupon(couponId),
    onSuccess: () => {
      toast.success(`Coupon deleted successfully!`);
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
      setIsDeleteModalOpen(false);
      setSelectedCoupon(null);
    },
    onError: (err: import('axios').AxiosError<import('@/types/api.types').ApiError>) => {
      toast.error(err?.response?.data?.message || 'Failed to delete coupon.');
    },
  });

  // Create Coupon
  const createCouponMutation = useMutation({
    mutationFn: (dto: import('@/types/coupon.types').CreateCouponDto) =>
      couponService.createCoupon(dto),
    onSuccess: (newCoupon) => {
      toast.success(`Coupon ${newCoupon.code} created successfully! 🎟️`);
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
      setIsCreateModalOpen(false);
      resetCouponForm();
    },
    onError: (err: import('axios').AxiosError<import('@/types/api.types').ApiError>) => {
      toast.error(err?.response?.data?.message || 'Failed to create coupon.');
    },
  });

  // Update Coupon
  const updateCouponMutation = useMutation({
    mutationFn: ({
      id,
      dto,
    }: {
      id: string;
      dto: Partial<import('@/types/coupon.types').CreateCouponDto>;
    }) => couponService.updateCoupon(id, dto),
    onSuccess: (updatedCoupon) => {
      toast.success(`Coupon ${updatedCoupon.code} updated successfully! 🎟️`);
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
      setIsEditModalOpen(false);
      setSelectedCoupon(null);
    },
    onError: (err: import('axios').AxiosError<import('@/types/api.types').ApiError>) => {
      toast.error(err?.response?.data?.message || 'Failed to update coupon.');
    },
  });

  // Slots Management Mutations
  const generateSlotsMutation = useMutation({
    mutationFn: () => adminService.generateSlots(),
    onSuccess: (data) => {
      toast.success(data.message || 'Slots generated successfully for all active arenas! 📅⚽');
    },
    onError: (err: import('axios').AxiosError<import('@/types/api.types').ApiError>) => {
      toast.error(err?.response?.data?.message || 'Failed to generate slots.');
    },
  });

  const cleanupSlotsMutation = useMutation({
    mutationFn: () => adminService.cleanUpOldSlots(),
    onSuccess: (data) => {
      toast.success(data.message || 'Cleaned up old unbooked slots successfully! 🧹🗑️');
    },
    onError: (err: import('axios').AxiosError<import('@/types/api.types').ApiError>) => {
      toast.error(err?.response?.data?.message || 'Failed to clean up old slots.');
    },
  });

  // Entrance animations on mount/auth load
  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'ADMIN') return;

    const ctx = gsap.context(() => {
      gsap.set('.animate-dashboard-item', { opacity: 0, y: 15 });

      const tl = gsap.timeline({ defaults: { ease: 'power3.out', duration: 0.8 } });
      tl.to('.animate-dashboard-item', {
        opacity: 1,
        y: 0,
        stagger: 0.05,
        duration: 0.5,
      });

      // Neon orb floating animation
      if (orbitRef.current) {
        gsap.to(orbitRef.current, {
          y: '+=25',
          x: '-=15',
          scale: 1.03,
          duration: 10,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      }
    }, pageContainerRef);

    return () => ctx.revert();
  }, [isAuthenticated, user, pageContainerRef]);

  // Auth Guards
  if (!isFetchingMe && !isAuthenticated) {
    if (typeof window !== 'undefined') {
      router.push(`/login?redirect=/admin`);
    }
    return null;
  }

  if (!isFetchingMe && isAuthenticated && user?.role !== 'ADMIN') {
    return (
      <div
        ref={pageContainerRef}
        onMouseMove={handleMouseMove}
        className="min-h-screen w-full flex flex-col items-center justify-center bg-[#050811] text-white p-4 font-jakarta relative overflow-hidden"
        style={
          {
            '--spotlight-x': '50%',
            '--spotlight-y': '50%',
          } as React.CSSProperties
        }
      >
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#111b2d_1px,transparent_1px),linear-gradient(to_bottom,#111b2d_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-[0.12] pointer-events-none" />

        <div className="relative z-10 text-center space-y-6 max-w-md p-8 sm:p-10 rounded-[32px] bg-[#0d1425]/30 border border-slate-800/80 backdrop-blur-3xl shadow-2xl">
          <div className="h-16 w-16 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto mb-4 animate-bounce">
            <ShieldAlert className="h-8 w-8 text-amber-400" />
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Access Restricted
          </h2>
          <p className="text-xs text-slate-400 font-semibold leading-relaxed">
            Managing the TurfSync administration ecosystem is restricted to certified administrators
            only.
          </p>

          <div className="pt-2">
            <Magnetic range={15} actionStrength={0.2}>
              <Button
                onClick={() => router.push('/dashboard')}
                className="w-full h-11 bg-gradient-to-r from-emerald-600 to-[#1e6b3e] hover:from-emerald-500 hover:to-[#195933] text-white font-bold text-xs uppercase tracking-wider rounded-xl cursor-pointer active:scale-95 transition-all shadow-lg"
              >
                Back to Dashboard
              </Button>
            </Magnetic>
          </div>
        </div>
      </div>
    );
  }

  if (isFetchingMe || !user) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#050811] text-white p-4">
        <div className="h-8 w-8 rounded-full border-2 border-emerald-500/20 border-t-emerald-400 animate-spin" />
      </div>
    );
  }

  return (
    <div
      ref={pageContainerRef}
      onMouseMove={handleMouseMove}
      className="min-h-screen w-full bg-[#050811] font-jakarta text-white py-28 px-4 sm:px-6 lg:px-8 relative overflow-hidden select-none"
      style={
        {
          '--spotlight-x': '50%',
          '--spotlight-y': '50%',
        } as React.CSSProperties
      }
    >
      {/* 🌌 High-tech Background Design Elements */}
      <div
        className="absolute inset-0 bg-[linear-gradient(to_right,#111b2d_1px,transparent_1px),linear-gradient(to_bottom,#111b2d_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-[0.16] pointer-events-none"
        style={{
          maskImage: 'radial-gradient(circle at center, white 40%, transparent 95%)',
          WebkitMaskImage: 'radial-gradient(circle at center, white 40%, transparent 95%)',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-300"
        style={{
          background:
            'radial-gradient(450px circle at var(--spotlight-x) var(--spotlight-y), rgba(16,185,129,0.03), transparent 50%)',
        }}
      />
      <div
        ref={orbitRef}
        className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-emerald-500/5 blur-[130px] rounded-full pointer-events-none will-change-transform"
      />

      <div className="max-w-7xl mx-auto space-y-8 relative z-10">
        {/* Page Top Breadcrumb */}
        <div className="animate-dashboard-item">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-[10px] font-black text-slate-500 uppercase tracking-widest hover:text-emerald-400 transition-colors duration-300"
          >
            Dashboard
          </Link>
          <span className="text-[10px] font-black text-slate-700 mx-2">/</span>
          <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">
            Admin Console
          </span>
        </div>

        {/* Dashboard Title & Quick Actions */}
        <div className="border-b border-slate-900 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4 animate-dashboard-item">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[9px] font-black uppercase tracking-widest px-3.5 py-1.5 rounded-full">
              <ShieldCheck className="h-3 w-3 animate-pulse" />
              <span>TurfSync Central Command</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Administrative Control Board
            </h1>
            <p className="text-xs text-slate-400 font-semibold leading-relaxed max-w-2xl">
              Inspect platform transactions, verify user registration status, manage active sport
              arenas, generate calendars, and view audit trails.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Magnetic range={10} actionStrength={0.15}>
              <Link
                href="/admin/slots"
                className="h-11 px-5 text-[10px] font-black uppercase tracking-wider bg-[#0d1425]/45 hover:bg-slate-900 border border-slate-900 text-white rounded-2xl flex items-center gap-2 transition-all hover:scale-103 active:scale-97 cursor-pointer"
              >
                <Sliders className="h-4 w-4 text-emerald-400" />
                Slots Controller
              </Link>
            </Magnetic>
            <Magnetic range={10} actionStrength={0.15}>
              <Button
                onClick={() => refetchStats()}
                disabled={isStatsLoading || isStatsRefetching}
                className="h-11 px-4 bg-[#0d1425]/45 hover:bg-slate-900 border border-slate-900 text-slate-300 rounded-2xl flex items-center gap-2 cursor-pointer transition-all"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isStatsRefetching ? 'animate-spin text-emerald-400' : ''}`}
                />
                Reload
              </Button>
            </Magnetic>
          </div>
        </div>

        {/* Minimalist Premium Tabs System */}
        <div className="flex overflow-x-auto pb-px border-b border-slate-900/60 gap-6 scrollbar-none animate-dashboard-item">
          {[
            { id: 'overview', label: 'Overview', icon: Activity },
            { id: 'users', label: 'Users Directory', icon: Users },
            { id: 'bookings', label: 'Bookings List', icon: Calendar },
            { id: 'turfs', label: 'Turf Analytics', icon: Trophy },
            { id: 'payments', label: 'Payments & Revenue', icon: DollarSign },
            { id: 'coupons', label: 'Coupons Management', icon: Ticket },
            { id: 'audit-logs', label: 'System Audit Logs', icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
                className={`pb-3 text-[10px] font-black uppercase tracking-widest border-b-2 transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
                  isActive
                    ? 'border-emerald-500 text-white'
                    : 'border-transparent text-slate-500 hover:text-slate-350'
                }`}
              >
                <Icon className={`h-4.5 w-4.5 ${isActive ? 'text-emerald-400' : ''}`} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Main Content Workspace */}
        <div className="min-h-[500px] w-full relative">
          {isStatsLoading ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
              <Loader2 className="h-8 w-8 text-emerald-450 animate-spin" />
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                Synchronizing with cluster telemetry...
              </p>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              {activeTab === 'overview' && (
                <motion.div
                  key="overview"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-8"
                >
                  {/* Overview Stats Cards */}
                  {stats && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 animate-dashboard-item">
                      {/* Metric 1: Users */}
                      <div className="p-6 rounded-[24px] bg-[#0d1425]/20 border border-slate-900 hover:border-slate-800/80 transition-all duration-300 relative overflow-hidden group shadow-2xl">
                        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                          <Users className="h-16 w-16 text-emerald-400" />
                        </div>
                        <span className="text-[8px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md uppercase tracking-wider">
                          Users Registry
                        </span>
                        <h3 className="text-3xl font-black text-white mt-3">
                          {stats.users?.total?.toLocaleString() || 0}
                        </h3>
                        <p className="text-[10px] text-slate-400 mt-2 font-bold flex items-center gap-1.5">
                          <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          <span>+{stats.users?.newToday || 0} registered today</span>
                        </p>
                      </div>

                      {/* Metric 2: Arenas */}
                      <div className="p-6 rounded-[24px] bg-[#0d1425]/20 border border-slate-900 hover:border-slate-800/80 transition-all duration-300 relative overflow-hidden group shadow-2xl">
                        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                          <Trophy className="h-16 w-16 text-emerald-400" />
                        </div>
                        <span className="text-[8px] font-black text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded-md uppercase tracking-wider">
                          Arenas Directory
                        </span>
                        <h3 className="text-3xl font-black text-white mt-3">
                          {stats.turfs?.total || 0}
                        </h3>
                        <p className="text-[10px] text-slate-400 mt-2 font-bold flex items-center gap-1.5">
                          <span className="text-emerald-400">
                            {stats.turfs?.active || 0} active
                          </span>
                          <span className="text-slate-600">•</span>
                          <span className="text-rose-450">
                            {stats.turfs?.inactive || 0} inactive
                          </span>
                        </p>
                      </div>

                      {/* Metric 3: Bookings */}
                      <div className="p-6 rounded-[24px] bg-[#0d1425]/20 border border-slate-900 hover:border-slate-800/80 transition-all duration-300 relative overflow-hidden group shadow-2xl">
                        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                          <Calendar className="h-16 w-16 text-emerald-400" />
                        </div>
                        <span className="text-[8px] font-black text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-md uppercase tracking-wider">
                          Reservations
                        </span>
                        <h3 className="text-3xl font-black text-white mt-3">
                          {stats.bookings?.total?.toLocaleString() || 0}
                        </h3>
                        <p className="text-[10px] text-slate-400 mt-2 font-bold flex items-center gap-2 flex-wrap">
                          <span className="text-emerald-400">
                            +{stats.bookings?.today || 0} today
                          </span>
                          <span className="text-slate-600">•</span>
                          <span className="text-amber-450">
                            {stats.bookings?.pending || 0} pending
                          </span>
                          <span className="text-slate-600">•</span>
                          <span className="text-rose-400">
                            {stats.bookings?.cancelled || 0} cancelled
                          </span>
                        </p>
                      </div>

                      {/* Metric 4: Revenue */}
                      <div className="p-6 rounded-[24px] bg-[#0d1425]/20 border border-slate-900 hover:border-slate-800/80 transition-all duration-300 relative overflow-hidden group shadow-2xl">
                        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                          <DollarSign className="h-16 w-16 text-emerald-400" />
                        </div>
                        <span className="text-[8px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md uppercase tracking-wider">
                          Gross Profits
                        </span>
                        <h3 className="text-3xl font-black text-white mt-3">
                          ৳{(stats.revenue?.total || 0).toLocaleString()}
                        </h3>
                        <p className="text-[10px] text-slate-400 mt-2 font-bold flex items-center gap-2 flex-wrap">
                          <span className="text-emerald-400">
                            ৳{stats.revenue?.today?.toLocaleString() || 0} today
                          </span>
                          <span className="text-slate-600">•</span>
                          <span className="text-white">
                            ৳{stats.revenue?.thisMonth?.toLocaleString() || 0} this month
                          </span>
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Revenue Analytics & Trends Chart (Feature 2) */}
                  <div className="bg-[#0d1425]/20 border border-slate-900 rounded-[28px] p-6 md:p-8 space-y-6 shadow-2xl relative overflow-hidden">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-900 pb-5">
                      <div className="space-y-1">
                        <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                          <TrendingUp className="h-4.5 w-4.5 text-emerald-450" />
                          Revenue & Bookings Trendline
                        </h3>
                        <p className="text-[10px] text-slate-500 font-bold">
                          Aggregated billing volume and booking velocity.
                        </p>
                      </div>

                      {/* Period Selection Controls */}
                      <div className="flex items-center bg-[#050811]/60 p-1.5 rounded-xl border border-slate-900/80 gap-1.5 self-start sm:self-center">
                        {(['daily', 'weekly', 'monthly'] as const).map((p) => (
                          <button
                            key={p}
                            onClick={() => setRevenuePeriod(p)}
                            className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                              revenuePeriod === p
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/10'
                                : 'text-slate-500 hover:text-slate-300 border border-transparent'
                            }`}
                          >
                            {p}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div
                      ref={revenueChartRef}
                      className="h-72 w-full relative flex items-center justify-center"
                    >
                      {isRevenueLoading ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5">
                          <Loader2 className="h-5 w-5 text-emerald-450 animate-spin" />
                          <span className="text-[9px] font-black uppercase tracking-wider text-slate-500">
                            Loading analytics data...
                          </span>
                        </div>
                      ) : !revenueData || revenueData.length === 0 ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center gap-1.5">
                          <AlertTriangle className="h-6 w-6 text-slate-655 animate-bounce" />
                          <span className="text-xs font-bold text-slate-500">
                            No billing data records in this period range.
                          </span>
                        </div>
                      ) : (
                        <AreaChart
                          width={revenueChartWidth}
                          height={288}
                          data={revenueData}
                          margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                        >
                          <defs>
                            <linearGradient id="colorAdminRevenue" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                              <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid stroke="#0f172a" strokeDasharray="3 3" vertical={false} />
                          <XAxis
                            dataKey="label"
                            stroke="#475569"
                            fontSize={9}
                            fontWeight="bold"
                            tickLine={false}
                            axisLine={false}
                            dy={10}
                          />
                          <YAxis
                            stroke="#475569"
                            fontSize={9}
                            fontWeight="bold"
                            tickLine={false}
                            axisLine={false}
                            tickFormatter={(val) => `৳${val}`}
                            dx={-5}
                          />
                          <RechartsTooltip content={<CustomRevenueTooltip />} />
                          <Area
                            type="monotone"
                            dataKey="revenue"
                            stroke="#10b981"
                            strokeWidth={2.5}
                            fillOpacity={1}
                            fill="url(#colorAdminRevenue)"
                          />
                          <Area
                            type="monotone"
                            dataKey="bookings"
                            stroke="#6366f1"
                            strokeWidth={1.5}
                            fill="none"
                            strokeDasharray="4 4"
                          />
                        </AreaChart>
                      )}
                    </div>
                  </div>

                  {/* System Utilities & Slot Management */}
                  <div className="p-6 rounded-[28px] bg-gradient-to-br from-[#060a16] to-[#04060f] border border-slate-900 shadow-xl space-y-6 animate-dashboard-item">
                    <div>
                      <h3 className="text-xs font-black text-emerald-450 uppercase tracking-widest flex items-center gap-2">
                        <Settings className="h-4 w-4" />
                        System Utilities & Maintenance
                      </h3>
                      <p className="text-[10px] text-slate-500 font-bold mt-1">
                        Perform administrative operations on database slots, schedules, and active
                        turf configurations.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Slot Generation utility */}
                      <div className="p-5 rounded-2xl bg-slate-950/40 border border-slate-900/60 space-y-3 hover:border-slate-800 transition-all">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-450">
                            <Calendar className="h-4 w-4" />
                          </div>
                          <div>
                            <h4 className="text-xs font-black text-white uppercase tracking-wider">
                              Generate Scheduling Slots
                            </h4>
                            <p className="text-[9px] text-slate-500 font-semibold">
                              Generates default time slots for the next 7 days across all active
                              arenas.
                            </p>
                          </div>
                        </div>
                        <Button
                          disabled={generateSlotsMutation.isPending}
                          onClick={() => generateSlotsMutation.mutate()}
                          className="w-full h-10 bg-gradient-to-r from-emerald-600 to-[#1e6b3e] hover:from-emerald-500 hover:to-[#195933] text-white font-bold text-xs uppercase tracking-wider rounded-xl cursor-pointer disabled:opacity-50"
                        >
                          {generateSlotsMutation.isPending ? 'Generating...' : 'Run Slot Generator'}
                        </Button>
                      </div>

                      {/* Slots Cleanup utility */}
                      <div className="p-5 rounded-2xl bg-slate-950/40 border border-slate-900/60 space-y-3 hover:border-slate-800 transition-all">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-450">
                            <Database className="h-4 w-4" />
                          </div>
                          <div>
                            <h4 className="text-xs font-black text-white uppercase tracking-wider">
                              Clean Up Old Slots
                            </h4>
                            <p className="text-[9px] text-slate-500 font-semibold">
                              Deletes unbooked time slots that are in the past to free database
                              indexes.
                            </p>
                          </div>
                        </div>
                        <Button
                          disabled={cleanupSlotsMutation.isPending}
                          onClick={() => cleanupSlotsMutation.mutate()}
                          className="w-full h-10 bg-rose-950/20 hover:bg-rose-900/30 border border-rose-500/20 hover:border-rose-500/50 text-rose-450 font-bold text-xs uppercase tracking-wider rounded-xl cursor-pointer disabled:opacity-50"
                        >
                          {cleanupSlotsMutation.isPending ? 'Cleaning...' : 'Run Cleanup Utility'}
                        </Button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'users' && (
                <motion.div
                  key="users"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-6"
                >
                  {/* Search and Telemetry Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="relative max-w-sm w-full">
                      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                      <input
                        type="text"
                        placeholder="Search by name, email, phone..."
                        value={usersSearch}
                        onChange={(e) => {
                          setUsersSearch(e.target.value);
                          setUsersPage(1);
                        }}
                        className="w-full h-11 pl-10 pr-4 bg-[#0d1425]/45 hover:bg-slate-900 focus:bg-slate-900 border border-slate-900 hover:border-slate-800 focus:border-emerald-500/50 rounded-2xl text-xs text-white placeholder-slate-500 focus:outline-none transition-all"
                      />
                    </div>
                    <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                      Showing {usersData?.data?.length || 0} of {usersData?.meta?.total || 0}{' '}
                      accounts
                    </div>
                  </div>

                  {/* Users Table / List */}
                  {isUsersLoading ? (
                    <div className="flex flex-col items-center justify-center py-20 gap-3">
                      <Loader2 className="h-6 w-6 text-emerald-400 animate-spin" />
                      <span className="text-[9px] font-black uppercase tracking-wider text-slate-500">
                        Querying auth ledger...
                      </span>
                    </div>
                  ) : !usersData?.data || usersData.data.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center gap-1.5 border border-slate-900 rounded-[28px] bg-[#0d1425]/10">
                      <Users className="h-8 w-8 text-slate-700" />
                      <span className="text-xs font-bold text-slate-500">
                        No user records matched your criteria.
                      </span>
                    </div>
                  ) : (
                    <div className="overflow-x-auto border border-slate-900/60 rounded-[24px] bg-[#0d1425]/10 backdrop-blur-3xl shadow-xl">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-900 text-[9px] font-black text-slate-500 uppercase tracking-widest bg-slate-950/20">
                            <th className="p-4 pl-6">Profile</th>
                            <th className="p-4">Contact</th>
                            <th className="p-4">Authorization</th>
                            <th className="p-4">Verification</th>
                            <th className="p-4">Telemetry</th>
                            <th className="p-4 pr-6 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-900/40 text-xs font-semibold text-slate-300">
                          {usersData.data.map((u) => (
                            <tr key={u.id} className="hover:bg-slate-900/10 transition-colors">
                              {/* Profile */}
                              <td className="p-4 pl-6 flex items-center gap-3">
                                <div className="h-8 w-8 rounded-full bg-gradient-to-br from-emerald-500/20 to-indigo-500/25 flex items-center justify-center text-[10px] font-black text-white border border-slate-800 uppercase">
                                  {u.name.substring(0, 2)}
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-white font-bold">{u.name}</span>
                                  <span className="text-[10px] text-slate-500">{u.email}</span>
                                </div>
                              </td>
                              {/* Contact */}
                              <td className="p-4">
                                <span className="text-slate-400 font-bold">{u.phone || 'N/A'}</span>
                              </td>
                              {/* Authorization Role */}
                              <td className="p-4">
                                <span
                                  className={`inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${
                                    u.role === 'ADMIN'
                                      ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                      : 'bg-slate-900 text-slate-400 border border-slate-800'
                                  }`}
                                >
                                  {u.role}
                                </span>
                              </td>
                              {/* Verification status */}
                              <td className="p-4">
                                <span
                                  className={`inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${
                                    u.isVerified
                                      ? 'bg-emerald-500/10 text-emerald-455 border border-emerald-500/20'
                                      : 'bg-rose-500/10 text-rose-455 border border-rose-500/20'
                                  }`}
                                >
                                  {u.isVerified ? 'Verified' : 'Pending'}
                                </span>
                              </td>
                              {/* Telemetry (Joined / Booking Count) */}
                              <td className="p-4">
                                <div className="flex flex-col text-[10px] text-slate-500 font-bold">
                                  <span>Joined {new Date(u.createdAt).toLocaleDateString()}</span>
                                  <span>{u._count?.bookings || 0} reservations</span>
                                </div>
                              </td>
                              {/* Actions (Feature 4) */}
                              <td className="p-4 pr-6 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  {/* Toggle status */}
                                  <button
                                    onClick={() => toggleStatusMutation.mutate(u.id)}
                                    disabled={toggleStatusMutation.isPending || u.id === user.id}
                                    title={u.isActive ? 'Disable account' : 'Enable account'}
                                    className={`p-2 rounded-lg border transition-all cursor-pointer disabled:opacity-40 active:scale-95 flex items-center justify-center ${
                                      u.isActive
                                        ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-455 border-rose-500/20'
                                        : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-455 border-emerald-500/20'
                                    }`}
                                  >
                                    {u.isActive ? (
                                      <UserX className="h-3.5 w-3.5" />
                                    ) : (
                                      <UserCheck className="h-3.5 w-3.5" />
                                    )}
                                  </button>

                                  {/* Role change */}
                                  {u.role === 'ADMIN' ? (
                                    <button
                                      onClick={() => demoteUserMutation.mutate(u.id)}
                                      disabled={demoteUserMutation.isPending || u.id === user.id}
                                      title="Demote to Regular User"
                                      className="p-2 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 transition-all cursor-pointer disabled:opacity-40 active:scale-95 flex items-center justify-center"
                                    >
                                      <ShieldAlert className="h-3.5 w-3.5" />
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => promoteUserMutation.mutate(u.id)}
                                      disabled={promoteUserMutation.isPending}
                                      title="Promote to Administrator"
                                      className="p-2 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 transition-all cursor-pointer disabled:opacity-40 active:scale-95 flex items-center justify-center"
                                    >
                                      <UserPlus className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Pagination Footer */}
                  {usersData?.meta && usersData.meta.totalPages > 1 && (
                    <div className="flex items-center justify-between border-t border-slate-900 pt-5">
                      <Button
                        onClick={() => setUsersPage((prev) => Math.max(prev - 1, 1))}
                        disabled={usersPage === 1}
                        className="h-10 bg-slate-950 border border-slate-900 hover:bg-slate-900 text-slate-300 text-[10px] font-black uppercase tracking-widest px-4 rounded-xl cursor-pointer disabled:opacity-40"
                      >
                        Previous
                      </Button>
                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                        Page {usersPage} of {usersData.meta.totalPages}
                      </span>
                      <Button
                        onClick={() =>
                          setUsersPage((prev) => Math.min(prev + 1, usersData.meta.totalPages))
                        }
                        disabled={usersPage === usersData.meta.totalPages}
                        className="h-10 bg-slate-950 border border-slate-900 hover:bg-slate-900 text-slate-300 text-[10px] font-black uppercase tracking-widest px-4 rounded-xl cursor-pointer disabled:opacity-40"
                      >
                        Next
                      </Button>
                    </div>
                  )}
                </motion.div>
              )}

              {activeTab === 'bookings' && (
                <motion.div
                  key="bookings"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-6"
                >
                  {/* Filter and Telemetry Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center bg-[#0d1425]/45 border border-slate-900 rounded-2xl p-1 gap-1.5">
                      {[
                        { id: '', label: 'All Bookings' },
                        { id: 'PENDING', label: 'Pending' },
                        { id: 'CONFIRMED', label: 'Confirmed' },
                        { id: 'COMPLETED', label: 'Completed' },
                        { id: 'CANCELLED', label: 'Cancelled' },
                      ].map((st) => (
                        <button
                          key={st.id}
                          onClick={() => {
                            setBookingsStatus(st.id);
                            setBookingsPage(1);
                          }}
                          className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                            bookingsStatus === st.id
                              ? 'bg-emerald-500/10 text-emerald-455 border border-emerald-500/10'
                              : 'text-slate-500 hover:text-slate-300 border border-transparent'
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>

                    <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                      Showing {bookingsData?.data?.length || 0} of {bookingsData?.meta?.total || 0}{' '}
                      records
                    </div>
                  </div>

                  {/* Bookings table */}
                  {isBookingsLoading ? (
                    <div className="flex flex-col items-center justify-center py-20 gap-3">
                      <Loader2 className="h-6 w-6 text-emerald-400 animate-spin" />
                      <span className="text-[9px] font-black uppercase tracking-wider text-slate-500">
                        Synchronizing booking logs...
                      </span>
                    </div>
                  ) : !bookingsData?.data || bookingsData.data.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center gap-1.5 border border-slate-900 rounded-[28px] bg-[#0d1425]/10">
                      <Calendar className="h-8 w-8 text-slate-700" />
                      <span className="text-xs font-bold text-slate-500">
                        No reservations match this query.
                      </span>
                    </div>
                  ) : (
                    <div className="overflow-x-auto border border-slate-900/60 rounded-[24px] bg-[#0d1425]/10 backdrop-blur-3xl shadow-xl">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-900 text-[9px] font-black text-slate-500 uppercase tracking-widest bg-slate-950/20">
                            <th className="p-4 pl-6">ID</th>
                            <th className="p-4">Customer</th>
                            <th className="p-4">Arena</th>
                            <th className="p-4">Time Slot</th>
                            <th className="p-4">Pricing</th>
                            <th className="p-4">Status</th>
                            <th className="p-4 pr-6 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-900/40 text-xs font-semibold text-slate-300">
                          {bookingsData.data.map((b) => (
                            <tr key={b.id} className="hover:bg-slate-900/10 transition-colors">
                              {/* ID */}
                              <td className="p-4 pl-6 font-mono text-[10px] text-slate-400">
                                #{b.id.substring(0, 8)}...
                              </td>
                              {/* Customer */}
                              <td className="p-4">
                                <div className="flex flex-col">
                                  <span className="text-white font-bold">
                                    {b.user?.name || 'Unknown'}
                                  </span>
                                  <span className="text-[10px] text-slate-500">
                                    {b.user?.phone || 'N/A'}
                                  </span>
                                </div>
                              </td>
                              {/* Arena */}
                              <td className="p-4">
                                <span className="text-slate-200 font-bold">
                                  {b.turf?.name || 'N/A'}
                                </span>
                              </td>
                              {/* Time slot */}
                              <td className="p-4">
                                <div className="flex flex-col text-[10px] text-slate-450">
                                  <span>
                                    {b.slot?.date
                                      ? new Date(b.slot.date).toLocaleDateString()
                                      : 'N/A'}
                                  </span>
                                  <span className="text-emerald-450 font-bold">
                                    {b.slot
                                      ? formatSlotRange(b.slot.startTime, b.slot.endTime)
                                      : 'N/A'}
                                  </span>
                                </div>
                              </td>
                              {/* Pricing */}
                              <td className="p-4">
                                <span className="text-white font-black">
                                  ৳{(b.totalAmount || 0).toLocaleString()}
                                </span>
                              </td>
                              {/* Status Badge */}
                              <td className="p-4">
                                <span
                                  className={`inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${
                                    b.status === 'COMPLETED'
                                      ? 'bg-emerald-500/10 text-emerald-455 border border-emerald-500/20'
                                      : b.status === 'CONFIRMED'
                                        ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                                        : b.status === 'CANCELLED'
                                          ? 'bg-rose-500/10 text-rose-455 border border-rose-500/20'
                                          : 'bg-amber-500/10 text-amber-455 border border-amber-500/20'
                                  }`}
                                >
                                  {b.status}
                                </span>
                              </td>
                              {/* Actions */}
                              <td className="p-4 pr-6 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  {b.status === 'PENDING' || b.status === 'CONFIRMED' ? (
                                    <button
                                      onClick={() => completeBookingMutation.mutate(b.id)}
                                      disabled={completeBookingMutation.isPending}
                                      title="Manually set status to Completed"
                                      className="h-8 px-3 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-455 border border-emerald-500/20 transition-all cursor-pointer disabled:opacity-40 active:scale-95 text-[9px] font-black uppercase tracking-widest flex items-center gap-1"
                                    >
                                      <CheckCircle className="h-3.5 w-3.5" />
                                      Complete
                                    </button>
                                  ) : (
                                    <span className="text-[10px] text-slate-600 font-bold uppercase tracking-wider mr-2">
                                      Closed
                                    </span>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Pagination Footer */}
                  {bookingsData?.meta && bookingsData.meta.totalPages > 1 && (
                    <div className="flex items-center justify-between border-t border-slate-900 pt-5">
                      <Button
                        onClick={() => setBookingsPage((prev) => Math.max(prev - 1, 1))}
                        disabled={bookingsPage === 1}
                        className="h-10 bg-slate-950 border border-slate-900 hover:bg-slate-900 text-slate-300 text-[10px] font-black uppercase tracking-widest px-4 rounded-xl cursor-pointer disabled:opacity-40"
                      >
                        Previous
                      </Button>
                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                        Page {bookingsPage} of {bookingsData.meta.totalPages}
                      </span>
                      <Button
                        onClick={() =>
                          setBookingsPage((prev) =>
                            Math.min(prev + 1, bookingsData.meta.totalPages)
                          )
                        }
                        disabled={bookingsPage === bookingsData.meta.totalPages}
                        className="h-10 bg-slate-950 border border-slate-900 hover:bg-slate-900 text-slate-300 text-[10px] font-black uppercase tracking-widest px-4 rounded-xl cursor-pointer disabled:opacity-40"
                      >
                        Next
                      </Button>
                    </div>
                  )}
                </motion.div>
              )}

              {activeTab === 'turfs' && (
                <motion.div
                  key="turfs"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-6"
                >
                  {/* Selector Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h3 className="text-sm font-black text-white uppercase tracking-wider">
                        Turf Analytics Panel
                      </h3>
                      <p className="text-[10px] text-slate-500 font-semibold">
                        Select a facility to inspect booking patterns and financial yield
                      </p>
                    </div>

                    <div className="relative max-w-xs w-full">
                      <select
                        value={activeAnalyticsTurfId}
                        onChange={(e) => setSelectedAnalyticsTurfId(e.target.value)}
                        className="w-full h-11 px-4 bg-[#0d1425]/45 hover:bg-slate-900 focus:bg-slate-900 border border-slate-900 hover:border-slate-800 focus:border-emerald-500/50 rounded-2xl text-xs text-white focus:outline-none transition-all cursor-pointer appearance-none"
                      >
                        {turfsDropdownData?.data?.map((t) => (
                          <option key={t.id} value={t.id} className="bg-slate-950 text-white">
                            {t.name} ({t.city})
                          </option>
                        ))}
                      </select>
                      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-slate-400">
                        <ChevronRight className="h-4 w-4 rotate-90" />
                      </div>
                    </div>
                  </div>

                  {/* Loader / Content */}
                  {isTurfAnalyticsLoading ? (
                    <div className="flex flex-col items-center justify-center py-20 gap-3">
                      <Loader2 className="h-6 w-6 text-emerald-400 animate-spin" />
                      <span className="text-[9px] font-black uppercase tracking-wider text-slate-500">
                        Analyzing turf telemetry data...
                      </span>
                    </div>
                  ) : !turfAnalytics ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center gap-1.5 border border-slate-900 rounded-[28px] bg-[#0d1425]/10">
                      <Trophy className="h-8 w-8 text-slate-700" />
                      <span className="text-xs font-bold text-slate-500">
                        No analytics records found for this turf.
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {/* Metric Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Bookings */}
                        <div className="p-6 rounded-[24px] bg-[#0d1425]/20 border border-slate-900 hover:border-slate-800/80 transition-all duration-300 relative overflow-hidden group shadow-2xl">
                          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                            <Calendar className="h-16 w-16 text-emerald-400" />
                          </div>
                          <span className="text-[8px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md uppercase tracking-wider">
                            Bookings Summary
                          </span>
                          <h3 className="text-3xl font-black text-white mt-3">
                            {turfAnalytics.bookings.total || 0}
                          </h3>
                          <div className="mt-4 space-y-1.5 text-[10px] text-slate-400 font-bold">
                            <div className="flex justify-between">
                              <span>Completed</span>
                              <span className="text-emerald-455">
                                {turfAnalytics.bookings.completed || 0}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span>Cancelled</span>
                              <span className="text-rose-455">
                                {turfAnalytics.bookings.cancelled || 0}
                              </span>
                            </div>
                            <div className="flex justify-between border-t border-slate-900/60 pt-1.5 text-[9px] uppercase tracking-wider text-slate-500">
                              <span>Completion Rate</span>
                              <span className="text-indigo-400">
                                {turfAnalytics.bookings.completionRate || '0%'}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Revenue */}
                        <div className="p-6 rounded-[24px] bg-[#0d1425]/20 border border-slate-900 hover:border-slate-800/80 transition-all duration-300 relative overflow-hidden group shadow-2xl">
                          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                            <DollarSign className="h-16 w-16 text-emerald-400" />
                          </div>
                          <span className="text-[8px] font-black text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-md uppercase tracking-wider">
                            Turf Revenue
                          </span>
                          <h3 className="text-3xl font-black text-emerald-405 mt-3">
                            ৳{(turfAnalytics.revenue.total || 0).toLocaleString()}
                          </h3>
                          <p className="text-[10px] text-slate-400 mt-2 font-bold">
                            Gross financial yield processed from completed reservations at this
                            arena.
                          </p>
                        </div>

                        {/* Ratings */}
                        <div className="p-6 rounded-[24px] bg-[#0d1425]/20 border border-slate-900 hover:border-slate-800/80 transition-all duration-300 relative overflow-hidden group shadow-2xl">
                          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                            <Trophy className="h-16 w-16 text-amber-400" />
                          </div>
                          <span className="text-[8px] font-black text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded-md uppercase tracking-wider">
                            Customer Rating
                          </span>
                          <h3 className="text-3xl font-black text-white mt-3 flex items-baseline gap-1">
                            <span>{Number(turfAnalytics.rating.average || 0).toFixed(1)}</span>
                            <span className="text-xs text-slate-500">/ 5.0</span>
                          </h3>
                          <p className="text-[10px] text-slate-400 mt-2 font-bold">
                            Based on {turfAnalytics.rating.total || 0} reviews left by turf sync
                            players.
                          </p>
                        </div>
                      </div>

                      {/* Popular Slots Section */}
                      <div className="p-6 rounded-[28px] border border-slate-900 bg-[#0d1425]/10 backdrop-blur-3xl shadow-xl">
                        <h4 className="text-xs font-black text-white uppercase tracking-wider mb-4">
                          Popular Booking Slot IDs
                        </h4>
                        {!turfAnalytics.popularSlots?.length ? (
                          <p className="text-xs text-slate-500">
                            No booking slot data recorded yet.
                          </p>
                        ) : (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                            {turfAnalytics.popularSlots.map((ps, idx) => (
                              <div
                                key={ps.slotId || idx}
                                className="p-4 rounded-xl border border-slate-900 bg-[#070c19]/50 flex flex-col justify-between"
                              >
                                <span className="text-[9px] font-black text-slate-500 uppercase tracking-wider">
                                  Slot Rank #{idx + 1}
                                </span>
                                <span className="text-xs font-mono text-emerald-450 mt-1 truncate">
                                  {ps.slotId.substring(0, 12)}...
                                </span>
                                <span className="text-[10px] text-slate-400 font-bold mt-2">
                                  {ps._count?.slotId || 0} bookings
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {activeTab === 'payments' && (
                <motion.div
                  key="payments"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-6"
                >
                  {/* Loader / Content */}
                  {isPaymentsLoading ? (
                    <div className="flex flex-col items-center justify-center py-20 gap-3">
                      <Loader2 className="h-6 w-6 text-emerald-400 animate-spin" />
                      <span className="text-[9px] font-black uppercase tracking-wider text-slate-500">
                        Querying ledger statistics...
                      </span>
                    </div>
                  ) : !paymentsReportData ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center gap-1.5 border border-slate-900 rounded-[28px] bg-[#0d1425]/10">
                      <DollarSign className="h-8 w-8 text-slate-700" />
                      <span className="text-xs font-bold text-slate-500">
                        No payment summaries available.
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {/* Financial KPI Summary Cards */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Successful Payments */}
                        <div className="p-6 rounded-[24px] bg-[#0d1425]/20 border border-slate-900 hover:border-slate-800/80 transition-all duration-300 relative overflow-hidden group shadow-2xl">
                          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                            <DollarSign className="h-16 w-16 text-emerald-400" />
                          </div>
                          <span className="text-[8px] font-black text-emerald-405 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md uppercase tracking-wider">
                            Settled Revenue
                          </span>
                          <h3 className="text-3xl font-black text-white mt-3">
                            ৳{(paymentsReportData.summary.totalPaid || 0).toLocaleString()}
                          </h3>
                          <p className="text-[10px] text-slate-400 mt-2 font-bold flex justify-between">
                            <span>Processing Success Rate:</span>
                            <span className="text-emerald-400 font-black">
                              {paymentsReportData.summary.successRate || '0%'}
                            </span>
                          </p>
                        </div>

                        {/* Total Failed */}
                        <div className="p-6 rounded-[24px] bg-[#0d1425]/20 border border-slate-900 hover:border-slate-800/80 transition-all duration-300 relative overflow-hidden group shadow-2xl">
                          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                            <AlertTriangle className="h-16 w-16 text-rose-455" />
                          </div>
                          <span className="text-[8px] font-black text-rose-455 bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded-md uppercase tracking-wider">
                            Failed Attempts
                          </span>
                          <h3 className="text-3xl font-black text-rose-455 mt-3">
                            ৳{(paymentsReportData.summary.totalFailed || 0).toLocaleString()}
                          </h3>
                          <p className="text-[10px] text-slate-450 mt-2 font-bold">
                            Total amount from unsuccessful Stripe checkouts and failed requests.
                          </p>
                        </div>

                        {/* Total Refunded */}
                        <div className="p-6 rounded-[24px] bg-[#0d1425]/20 border border-slate-900 hover:border-slate-800/80 transition-all duration-300 relative overflow-hidden group shadow-2xl">
                          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                            <RefreshCw className="h-16 w-16 text-amber-400" />
                          </div>
                          <span className="text-[8px] font-black text-amber-405 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-md uppercase tracking-wider">
                            Refunds Executed
                          </span>
                          <h3 className="text-3xl font-black text-amber-455 mt-3">
                            ৳{(paymentsReportData.summary.totalRefunded || 0).toLocaleString()}
                          </h3>
                          <p className="text-[10px] text-slate-400 mt-2 font-bold">
                            Capital refunded back to players from canceled time slot reservations.
                          </p>
                        </div>
                      </div>

                      {/* Transaction Table */}
                      <div className="space-y-3">
                        <h4 className="text-xs font-black text-white uppercase tracking-wider">
                          Stripe Ledger History
                        </h4>

                        <div className="overflow-x-auto border border-slate-900/60 rounded-[24px] bg-[#0d1425]/10 backdrop-blur-3xl shadow-xl">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="border-b border-slate-900 text-[9px] font-black text-slate-500 uppercase tracking-widest bg-slate-950/20">
                                <th className="p-4 pl-6">ID</th>
                                <th className="p-4">Booking Reference</th>
                                <th className="p-4">Paid Amount</th>
                                <th className="p-4">Status</th>
                                <th className="p-4">Timestamp</th>
                                <th className="p-4 pr-6 text-right">Stripe Reference</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-900/40 text-xs font-semibold text-slate-300">
                              {paymentsReportData.recentPayments.map((p) => (
                                <tr key={p.id} className="hover:bg-slate-900/10 transition-colors">
                                  {/* ID */}
                                  <td className="p-4 pl-6 font-mono text-[10px] text-slate-400">
                                    {p.id}
                                  </td>
                                  {/* Booking reference */}
                                  <td className="p-4 font-mono text-[10px] text-slate-500">
                                    #{p.bookingId.substring(0, 8)}...
                                  </td>
                                  {/* Amount */}
                                  <td className="p-4 text-white font-bold">
                                    ৳{(p.amount || 0).toLocaleString()}
                                  </td>
                                  {/* Status */}
                                  <td className="p-4">
                                    <span
                                      className={`inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${
                                        p.status === 'PAID'
                                          ? 'bg-emerald-500/10 text-emerald-455 border border-emerald-500/20'
                                          : p.status === 'FAILED'
                                            ? 'bg-rose-500/10 text-rose-455 border border-rose-500/20'
                                            : p.status === 'REFUNDED'
                                              ? 'bg-amber-500/10 text-amber-455 border border-amber-500/20'
                                              : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                                      }`}
                                    >
                                      {p.status}
                                    </span>
                                  </td>
                                  {/* Timestamp */}
                                  <td className="p-4 text-slate-400 font-bold">
                                    {p.paidAt ? new Date(p.paidAt).toLocaleString() : 'N/A'}
                                  </td>
                                  {/* Details */}
                                  <td className="p-4 pr-6 text-right text-[10px] font-mono text-slate-500 max-w-[200px] truncate">
                                    {p.stripePaymentIntentId || (
                                      <span className="text-slate-700 italic">N/A</span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {activeTab === 'audit-logs' && (
                <motion.div
                  key="audit-logs"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-6"
                >
                  {/* Search Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="relative max-w-sm w-full">
                      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                      <input
                        type="text"
                        placeholder="Search logs by action or details..."
                        value={logsSearch}
                        onChange={(e) => {
                          setLogsSearch(e.target.value);
                          setLogsPage(1);
                        }}
                        className="w-full h-11 pl-10 pr-4 bg-[#0d1425]/45 hover:bg-slate-900 focus:bg-slate-900 border border-slate-900 hover:border-slate-800 focus:border-emerald-500/50 rounded-2xl text-xs text-white placeholder-slate-500 focus:outline-none transition-all"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
                      <span className="text-[10px] text-slate-550 font-bold uppercase tracking-wider">
                        Telemetry Logger Active
                      </span>
                    </div>
                  </div>

                  {/* Logs Table */}
                  {isLogsLoading ? (
                    <div className="flex flex-col items-center justify-center py-20 gap-3">
                      <Loader2 className="h-6 w-6 text-emerald-400 animate-spin" />
                      <span className="text-[9px] font-black uppercase tracking-wider text-slate-500">
                        Querying audit ledger...
                      </span>
                    </div>
                  ) : !logsData?.data || logsData.data.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center gap-1.5 border border-slate-900 rounded-[28px] bg-[#0d1425]/10">
                      <FileText className="h-8 w-8 text-slate-700" />
                      <span className="text-xs font-bold text-slate-500">
                        No security logs match your search.
                      </span>
                    </div>
                  ) : (
                    <div className="overflow-x-auto border border-slate-900/60 rounded-[24px] bg-[#0d1425]/10 backdrop-blur-3xl shadow-xl">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-900 text-[9px] font-black text-slate-500 uppercase tracking-widest bg-slate-950/20">
                            <th className="p-4 pl-6">Timestamp</th>
                            <th className="p-4">Administrator</th>
                            <th className="p-4">Action</th>
                            <th className="p-4">Target Node</th>
                            <th className="p-4 pr-6 text-right">Details Payload</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-900/40 text-xs font-semibold text-slate-300">
                          {logsData.data.map((log) => (
                            <tr key={log.id} className="hover:bg-slate-900/10 transition-colors">
                              {/* Timestamp */}
                              <td className="p-4 pl-6 text-slate-400 font-bold">
                                {new Date(log.createdAt).toLocaleString()}
                              </td>
                              {/* Administrator */}
                              <td className="p-4">
                                <div className="flex flex-col">
                                  <span className="text-white font-bold">
                                    {log.admin?.name || 'System'}
                                  </span>
                                  <span className="text-[10px] text-slate-500">
                                    {log.admin?.email || 'system@turfsync.com'}
                                  </span>
                                </div>
                              </td>
                              {/* Action */}
                              <td className="p-4">
                                <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                                  {log.action}
                                </span>
                              </td>
                              {/* Target Node */}
                              <td className="p-4">
                                {log.targetType ? (
                                  <div className="flex flex-col text-[10px] font-bold">
                                    <span className="text-slate-200">{log.targetType}</span>
                                    <span className="text-slate-500 font-mono">
                                      {log.targetId?.substring(0, 8)}...
                                    </span>
                                  </div>
                                ) : (
                                  <span className="text-slate-600 italic">Global</span>
                                )}
                              </td>
                              {/* Details Payload */}
                              <td className="p-4 pr-6 text-right font-mono text-[10px] text-slate-500 max-w-[280px] truncate">
                                {log.details ? (
                                  JSON.stringify(log.details)
                                ) : (
                                  <span className="text-slate-700 italic">None</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Pagination Footer */}
                  {logsData?.meta && logsData.meta.totalPages > 1 && (
                    <div className="flex items-center justify-between border-t border-slate-900 pt-5">
                      <Button
                        onClick={() => setLogsPage((prev) => Math.max(prev - 1, 1))}
                        disabled={logsPage === 1}
                        className="h-10 bg-slate-950 border border-slate-900 hover:bg-slate-900 text-slate-300 text-[10px] font-black uppercase tracking-widest px-4 rounded-xl cursor-pointer disabled:opacity-40"
                      >
                        Previous
                      </Button>
                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                        Page {logsPage} of {logsData.meta.totalPages}
                      </span>
                      <Button
                        onClick={() =>
                          setLogsPage((prev) => Math.min(prev + 1, logsData.meta.totalPages))
                        }
                        disabled={logsPage === logsData.meta.totalPages}
                        className="h-10 bg-slate-950 border border-slate-900 hover:bg-slate-900 text-slate-300 text-[10px] font-black uppercase tracking-widest px-4 rounded-xl cursor-pointer disabled:opacity-40"
                      >
                        Next
                      </Button>
                    </div>
                  )}
                </motion.div>
              )}

              {activeTab === 'coupons' && (
                <motion.div
                  key="coupons"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-6"
                >
                  {/* Header Actions */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h2 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                        <Ticket className="h-4.5 w-4.5 text-emerald-450" />
                        Coupons Registry
                      </h2>
                      <p className="text-[10px] text-slate-500 font-bold">
                        Create, edit, toggle active status, and track usage limits for promotional
                        booking coupons.
                      </p>
                    </div>
                    <Button
                      onClick={() => {
                        resetCouponForm();
                        setIsCreateModalOpen(true);
                      }}
                      className="h-10 px-4 bg-gradient-to-r from-emerald-600 to-[#1e6b3e] hover:from-emerald-500 hover:to-[#195933] text-white rounded-xl flex items-center gap-2 cursor-pointer transition-all self-start sm:self-center"
                    >
                      <Plus className="h-4 w-4" />
                      Create Coupon
                    </Button>
                  </div>

                  {/* Coupons Table */}
                  {isCouponsLoading ? (
                    <div className="flex flex-col items-center justify-center py-20 gap-3">
                      <Loader2 className="h-6 w-6 text-emerald-450 animate-spin" />
                      <span className="text-[9px] font-black uppercase tracking-wider text-slate-500">
                        Querying coupon ledger...
                      </span>
                    </div>
                  ) : !couponsData?.data || couponsData.data.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center gap-1.5 border border-slate-900 rounded-[28px] bg-[#0d1425]/10">
                      <Ticket className="h-8 w-8 text-slate-700" />
                      <span className="text-xs font-bold text-slate-500">
                        No coupons found. Create one to get started!
                      </span>
                    </div>
                  ) : (
                    <div className="overflow-x-auto border border-slate-900/60 rounded-[24px] bg-[#0d1425]/10 backdrop-blur-3xl shadow-xl">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-900 text-[9px] font-black text-slate-500 uppercase tracking-widest bg-slate-950/20">
                            <th className="p-4 pl-6">Code & Details</th>
                            <th className="p-4">Discount</th>
                            <th className="p-4">Criteria</th>
                            <th className="p-4">Usage Tracker</th>
                            <th className="p-4">Validity</th>
                            <th className="p-4">Status</th>
                            <th className="p-4 pr-6 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-900/40 text-xs font-semibold text-slate-300">
                          {couponsData.data.map((c) => {
                            const isExpired = new Date(c.validUntil) < new Date();
                            return (
                              <tr key={c.id} className="hover:bg-slate-900/10 transition-colors">
                                {/* Code & details */}
                                <td className="p-4 pl-6">
                                  <div className="flex flex-col">
                                    <span className="text-white font-black tracking-wider uppercase flex items-center gap-1.5">
                                      <Ticket className="h-3.5 w-3.5 text-emerald-450" />
                                      {c.code}
                                    </span>
                                    <span className="text-[10px] text-slate-500 max-w-[200px] truncate">
                                      {c.description || 'No description'}
                                    </span>
                                  </div>
                                </td>
                                {/* Discount */}
                                <td className="p-4">
                                  <div className="flex items-center gap-1 text-emerald-400 font-bold">
                                    {c.discountType === 'PERCENTAGE' ? (
                                      <>
                                        <Percent className="h-3.5 w-3.5" />
                                        <span>{c.discountValue}% Off</span>
                                      </>
                                    ) : (
                                      <span>৳{c.discountValue} Flat</span>
                                    )}
                                  </div>
                                </td>
                                {/* Criteria */}
                                <td className="p-4">
                                  <div className="flex flex-col text-[10px] text-slate-400">
                                    <span>Min Spend: ৳{c.minOrderAmount}</span>
                                    {c.discountType === 'PERCENTAGE' && (
                                      <span>Max Cap: ৳{c.maxDiscountAmount}</span>
                                    )}
                                  </div>
                                </td>
                                {/* Usage */}
                                <td className="p-4">
                                  <div className="flex flex-col text-[10px] text-slate-450">
                                    <span>
                                      Usages: {c._count?.couponUsages || 0} / {c.usageLimit || '∞'}
                                    </span>
                                    <span>User Limit: {c.userUsageLimit}</span>
                                  </div>
                                </td>
                                {/* Validity */}
                                <td className="p-4">
                                  <div className="flex flex-col text-[10px] text-slate-500">
                                    <span>From: {new Date(c.validFrom).toLocaleDateString()}</span>
                                    <span>
                                      Until: {new Date(c.validUntil).toLocaleDateString()}
                                    </span>
                                  </div>
                                </td>
                                {/* Status */}
                                <td className="p-4">
                                  {isExpired ? (
                                    <span className="inline-flex items-center gap-1 text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-500 border border-rose-500/20">
                                      Expired
                                    </span>
                                  ) : c.isActive ? (
                                    <span className="inline-flex items-center gap-1 text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                      Active
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-900 text-slate-500 border border-slate-800">
                                      Paused
                                    </span>
                                  )}
                                </td>
                                {/* Actions */}
                                <td className="p-4 pr-6 text-right">
                                  <div className="flex items-center justify-end gap-2">
                                    {/* Toggle Active status */}
                                    <button
                                      onClick={() => toggleCouponStatusMutation.mutate(c.id)}
                                      disabled={toggleCouponStatusMutation.isPending || isExpired}
                                      title={c.isActive ? 'Pause Coupon' : 'Activate Coupon'}
                                      className={`p-2 rounded-lg border transition-all cursor-pointer disabled:opacity-40 active:scale-95 flex items-center justify-center ${
                                        c.isActive
                                          ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border-rose-500/20'
                                          : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/20'
                                      }`}
                                    >
                                      {toggleCouponStatusMutation.isPending ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                      ) : c.isActive ? (
                                        <UserX className="h-3.5 w-3.5" />
                                      ) : (
                                        <UserCheck className="h-3.5 w-3.5" />
                                      )}
                                    </button>

                                    {/* Edit Coupon */}
                                    <button
                                      onClick={() => {
                                        setSelectedCoupon(c);
                                        setIsEditModalOpen(true);
                                        couponService
                                          .getCouponById(c.id)
                                          .then((fresh) => {
                                            setSelectedCoupon(fresh);
                                            resetCouponForm(fresh);
                                          })
                                          .catch(() => {
                                            resetCouponForm(c);
                                            toast.error(
                                              'Latest coupon could not be loaded. Showing the list copy.'
                                            );
                                          });
                                      }}
                                      title="Edit Coupon"
                                      className="p-2 rounded-lg border bg-slate-900 border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white transition-all cursor-pointer active:scale-95 flex items-center justify-center"
                                    >
                                      <Edit className="h-3.5 w-3.5" />
                                    </button>

                                    {/* Delete Coupon */}
                                    <button
                                      onClick={() => {
                                        setSelectedCoupon(c);
                                        setIsDeleteModalOpen(true);
                                      }}
                                      title="Delete Coupon"
                                      className="p-2 rounded-lg border bg-rose-500/10 border-rose-500/20 text-rose-455 hover:bg-rose-500/20 transition-all cursor-pointer active:scale-95 flex items-center justify-center"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Pagination */}
                  {couponsData && couponsData.meta.totalPages > 1 && (
                    <div className="flex items-center justify-between border-t border-slate-900 pt-5">
                      <Button
                        onClick={() => setCouponsPage((prev) => Math.max(prev - 1, 1))}
                        disabled={couponsPage === 1}
                        className="h-10 bg-slate-950 border border-slate-900 hover:bg-slate-900 text-slate-300 text-[10px] font-black uppercase tracking-widest px-4 rounded-xl cursor-pointer disabled:opacity-40"
                      >
                        Previous
                      </Button>
                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                        Page {couponsPage} of {couponsData.meta.totalPages}
                      </span>
                      <Button
                        onClick={() =>
                          setCouponsPage((prev) => Math.min(prev + 1, couponsData.meta.totalPages))
                        }
                        disabled={couponsPage === couponsData.meta.totalPages}
                        className="h-10 bg-slate-950 border border-slate-900 hover:bg-slate-900 text-slate-300 text-[10px] font-black uppercase tracking-widest px-4 rounded-xl cursor-pointer disabled:opacity-40"
                      >
                        Next
                      </Button>
                    </div>
                  )}
                </motion.div>
              )}

              {/* Placeholder Card for other tabs */}
              {activeTab !== 'overview' &&
                activeTab !== 'users' &&
                activeTab !== 'bookings' &&
                activeTab !== 'turfs' &&
                activeTab !== 'payments' &&
                activeTab !== 'coupons' &&
                activeTab !== 'audit-logs' && (
                  <motion.div
                    key="other-tabs-placeholder"
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -15 }}
                    className="bg-[#0d1425]/10 border border-slate-900 rounded-[28px] p-12 flex flex-col items-center justify-center text-center space-y-4 min-h-[400px]"
                  >
                    <div className="h-14 w-14 rounded-full bg-emerald-500/5 flex items-center justify-center border border-emerald-500/10">
                      <Loader2 className="h-6 w-6 text-emerald-400 animate-pulse" />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-md font-black text-white uppercase tracking-wider">
                        Module Initializing...
                      </h3>
                      <p className="text-xs text-slate-500 max-w-md">
                        The requested admin module is currently being compiled and linked. Choose
                        another tab or verify system logs in the Overview console.
                      </p>
                    </div>
                    <Button
                      onClick={() => setActiveTab('overview')}
                      className="h-10 bg-gradient-to-r from-emerald-600 to-[#1e6b3e] hover:from-emerald-500 hover:to-[#195933] text-white font-bold text-xs uppercase tracking-wider px-6 rounded-xl cursor-pointer"
                    >
                      Return to Overview
                    </Button>
                  </motion.div>
                )}
            </AnimatePresence>
          )}
        </div>
      </div>

      {/* Create Coupon Modal */}
      <AnimatePresence>
        {isCreateModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCreateModalOpen(false)}
              className="absolute inset-0 bg-[#050811]/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative z-10 w-full max-w-xl p-6 sm:p-8 rounded-[28px] bg-[#0d1425] border border-slate-800 shadow-2xl text-left space-y-6 max-h-[90vh] overflow-y-auto"
            >
              <div className="border-b border-slate-900 pb-3 flex items-center justify-between">
                <h3 className="text-md font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Ticket className="h-5 w-5 text-emerald-450" />
                  Create New Coupon
                </h3>
                <button
                  onClick={() => setIsCreateModalOpen(false)}
                  className="text-slate-500 hover:text-white transition-colors font-bold text-xs uppercase"
                >
                  Close
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createCouponMutation.mutate({
                    code: formCode.trim().toUpperCase(),
                    description: formDescription.trim() || undefined,
                    discountType: formDiscountType,
                    discountValue: Number(formDiscountValue),
                    minOrderAmount: Number(formMinOrderAmount),
                    maxDiscountAmount: Number(formMaxDiscountAmount),
                    usageLimit: formUsageLimit ? Number(formUsageLimit) : undefined,
                    userUsageLimit: Number(formUserUsageLimit),
                    validFrom: new Date(formValidFrom).toISOString(),
                    validUntil: new Date(formValidUntil).toISOString(),
                    isActive: formIsActive,
                  });
                }}
                className="space-y-4 text-xs font-semibold text-slate-300"
              >
                {/* Coupon Code */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                      Coupon Code
                    </label>
                    <input
                      type="text"
                      required
                      value={formCode}
                      onChange={(e) => setFormCode(e.target.value)}
                      placeholder="e.g. SUMMER50"
                      className="w-full h-10 px-3 rounded-lg border border-slate-850 bg-slate-950/40 focus:border-emerald-500/25 outline-none text-xs font-semibold text-white placeholder-slate-650"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                      Discount Type
                    </label>
                    <select
                      value={formDiscountType}
                      onChange={(e) =>
                        setFormDiscountType(e.target.value as 'PERCENTAGE' | 'FIXED')
                      }
                      className="w-full h-10 px-3 rounded-lg border border-slate-850 bg-[#0d1425] text-xs font-semibold text-white focus:border-emerald-500/25 outline-none"
                    >
                      <option value="PERCENTAGE">PERCENTAGE (%)</option>
                      <option value="FIXED">FIXED (৳)</option>
                    </select>
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                    Description
                  </label>
                  <input
                    type="text"
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="e.g. Get 50% discount on summer booking slots"
                    className="w-full h-10 px-3 rounded-lg border border-slate-850 bg-slate-950/40 focus:border-emerald-500/25 outline-none text-xs font-semibold text-white placeholder-slate-650"
                  />
                </div>

                {/* Discount Value, Min Order, Max Discount */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                      Discount Value
                    </label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={formDiscountValue}
                      onChange={(e) => setFormDiscountValue(Number(e.target.value))}
                      className="w-full h-10 px-3 rounded-lg border border-slate-850 bg-slate-950/40 focus:border-emerald-500/25 outline-none text-xs font-semibold text-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                      Min Order Amount
                    </label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={formMinOrderAmount}
                      onChange={(e) => setFormMinOrderAmount(Number(e.target.value))}
                      className="w-full h-10 px-3 rounded-lg border border-slate-850 bg-slate-950/40 focus:border-emerald-500/25 outline-none text-xs font-semibold text-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                      Max Discount Amount
                    </label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={formMaxDiscountAmount}
                      onChange={(e) => setFormMaxDiscountAmount(Number(e.target.value))}
                      className="w-full h-10 px-3 rounded-lg border border-slate-850 bg-slate-950/40 focus:border-emerald-500/25 outline-none text-xs font-semibold text-white"
                    />
                  </div>
                </div>

                {/* Usage Limits */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                      Total Usage Limit (Optional)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={formUsageLimit}
                      onChange={(e) => setFormUsageLimit(e.target.value)}
                      placeholder="Unlimited if empty"
                      className="w-full h-10 px-3 rounded-lg border border-slate-850 bg-slate-950/40 focus:border-emerald-500/25 outline-none text-xs font-semibold text-white placeholder-slate-650"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                      Usage Limit Per User
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={formUserUsageLimit}
                      onChange={(e) => setFormUserUsageLimit(Number(e.target.value))}
                      className="w-full h-10 px-3 rounded-lg border border-slate-850 bg-slate-950/40 focus:border-emerald-500/25 outline-none text-xs font-semibold text-white"
                    />
                  </div>
                </div>

                {/* Validity Dates */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                      Valid From
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={formValidFrom}
                      onChange={(e) => setFormValidFrom(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-850 bg-[#0d1425] text-xs font-semibold text-white focus:border-emerald-500/25 outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                      Valid Until
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={formValidUntil}
                      onChange={(e) => setFormValidUntil(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-850 bg-[#0d1425] text-xs font-semibold text-white focus:border-emerald-500/25 outline-none"
                    />
                  </div>
                </div>

                {/* Is Active Status checkbox */}
                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    id="formIsActiveCreate"
                    checked={formIsActive}
                    onChange={(e) => setFormIsActive(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-800 bg-[#050811] text-emerald-500 focus:ring-0 cursor-pointer"
                  />
                  <label
                    htmlFor="formIsActiveCreate"
                    className="text-[10px] font-black text-slate-400 uppercase tracking-wider cursor-pointer"
                  >
                    Active on Creation
                  </label>
                </div>

                {/* Submit actions */}
                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-900">
                  <Button
                    type="button"
                    onClick={() => setIsCreateModalOpen(false)}
                    className="h-10 px-5 bg-slate-950 border border-slate-900 hover:bg-slate-900 text-slate-355 text-[10px] font-black uppercase tracking-widest rounded-xl cursor-pointer"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createCouponMutation.isPending}
                    className="h-10 px-5 bg-gradient-to-r from-emerald-600 to-[#1e6b3e] hover:from-emerald-500 hover:to-[#195933] text-white text-[10px] font-black uppercase tracking-widest rounded-xl cursor-pointer disabled:opacity-50"
                  >
                    {createCouponMutation.isPending ? 'Creating...' : 'Create Coupon'}
                  </Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Coupon Modal */}
      <AnimatePresence>
        {isEditModalOpen && selectedCoupon && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsEditModalOpen(false)}
              className="absolute inset-0 bg-[#050811]/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative z-10 w-full max-w-xl p-6 sm:p-8 rounded-[28px] bg-[#0d1425] border border-slate-800 shadow-2xl text-left space-y-6 max-h-[90vh] overflow-y-auto"
            >
              <div className="border-b border-slate-900 pb-3 flex items-center justify-between">
                <h3 className="text-md font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Ticket className="h-5 w-5 text-emerald-450" />
                  Edit Coupon ({selectedCoupon.code})
                </h3>
                <button
                  onClick={() => setIsEditModalOpen(false)}
                  className="text-slate-500 hover:text-white transition-colors font-bold text-xs uppercase"
                >
                  Close
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateCouponMutation.mutate({
                    id: selectedCoupon.id,
                    dto: {
                      code: formCode.trim().toUpperCase(),
                      description: formDescription.trim() || undefined,
                      discountType: formDiscountType,
                      discountValue: Number(formDiscountValue),
                      minOrderAmount: Number(formMinOrderAmount),
                      maxDiscountAmount: Number(formMaxDiscountAmount),
                      usageLimit: formUsageLimit ? Number(formUsageLimit) : undefined,
                      userUsageLimit: Number(formUserUsageLimit),
                      validFrom: new Date(formValidFrom).toISOString(),
                      validUntil: new Date(formValidUntil).toISOString(),
                      isActive: formIsActive,
                    },
                  });
                }}
                className="space-y-4 text-xs font-semibold text-slate-300"
              >
                {/* Coupon Code */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                      Coupon Code
                    </label>
                    <input
                      type="text"
                      required
                      value={formCode}
                      onChange={(e) => setFormCode(e.target.value)}
                      placeholder="e.g. SUMMER50"
                      className="w-full h-10 px-3 rounded-lg border border-slate-850 bg-slate-950/40 focus:border-emerald-500/25 outline-none text-xs font-semibold text-white placeholder-slate-650"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                      Discount Type
                    </label>
                    <select
                      value={formDiscountType}
                      onChange={(e) =>
                        setFormDiscountType(e.target.value as 'PERCENTAGE' | 'FIXED')
                      }
                      className="w-full h-10 px-3 rounded-lg border border-slate-850 bg-[#0d1425] text-xs font-semibold text-white focus:border-emerald-500/25 outline-none"
                    >
                      <option value="PERCENTAGE">PERCENTAGE (%)</option>
                      <option value="FIXED">FIXED (৳)</option>
                    </select>
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                    Description
                  </label>
                  <input
                    type="text"
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="e.g. Get 50% discount on summer booking slots"
                    className="w-full h-10 px-3 rounded-lg border border-slate-850 bg-slate-950/40 focus:border-emerald-500/25 outline-none text-xs font-semibold text-white placeholder-slate-650"
                  />
                </div>

                {/* Discount Value, Min Order, Max Discount */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                      Discount Value
                    </label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={formDiscountValue}
                      onChange={(e) => setFormDiscountValue(Number(e.target.value))}
                      className="w-full h-10 px-3 rounded-lg border border-slate-850 bg-slate-950/40 focus:border-emerald-500/25 outline-none text-xs font-semibold text-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                      Min Order Amount
                    </label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={formMinOrderAmount}
                      onChange={(e) => setFormMinOrderAmount(Number(e.target.value))}
                      className="w-full h-10 px-3 rounded-lg border border-slate-850 bg-slate-950/40 focus:border-emerald-500/25 outline-none text-xs font-semibold text-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                      Max Discount Amount
                    </label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={formMaxDiscountAmount}
                      onChange={(e) => setFormMaxDiscountAmount(Number(e.target.value))}
                      className="w-full h-10 px-3 rounded-lg border border-slate-850 bg-slate-950/40 focus:border-emerald-500/25 outline-none text-xs font-semibold text-white"
                    />
                  </div>
                </div>

                {/* Usage Limits */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                      Total Usage Limit (Optional)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={formUsageLimit}
                      onChange={(e) => setFormUsageLimit(e.target.value)}
                      placeholder="Unlimited if empty"
                      className="w-full h-10 px-3 rounded-lg border border-slate-850 bg-slate-950/40 focus:border-emerald-500/25 outline-none text-xs font-semibold text-white placeholder-slate-650"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                      Usage Limit Per User
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={formUserUsageLimit}
                      onChange={(e) => setFormUserUsageLimit(Number(e.target.value))}
                      className="w-full h-10 px-3 rounded-lg border border-slate-850 bg-slate-950/40 focus:border-emerald-500/25 outline-none text-xs font-semibold text-white"
                    />
                  </div>
                </div>

                {/* Validity Dates */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                      Valid From
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={formValidFrom}
                      onChange={(e) => setFormValidFrom(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-850 bg-[#0d1425] text-xs font-semibold text-white focus:border-emerald-500/25 outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                      Valid Until
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={formValidUntil}
                      onChange={(e) => setFormValidUntil(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-850 bg-[#0d1425] text-xs font-semibold text-white focus:border-emerald-500/25 outline-none"
                    />
                  </div>
                </div>

                {/* Is Active Status checkbox */}
                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    id="formIsActiveEdit"
                    checked={formIsActive}
                    onChange={(e) => setFormIsActive(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-800 bg-[#050811] text-emerald-500 focus:ring-0 cursor-pointer"
                  />
                  <label
                    htmlFor="formIsActiveEdit"
                    className="text-[10px] font-black text-slate-400 uppercase tracking-wider cursor-pointer"
                  >
                    Active Status
                  </label>
                </div>

                {/* Submit actions */}
                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-900">
                  <Button
                    type="button"
                    onClick={() => setIsEditModalOpen(false)}
                    className="h-10 px-5 bg-slate-950 border border-slate-900 hover:bg-slate-900 text-slate-350 text-[10px] font-black uppercase tracking-widest rounded-xl cursor-pointer"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={updateCouponMutation.isPending}
                    className="h-10 px-5 bg-gradient-to-r from-emerald-600 to-[#1e6b3e] hover:from-emerald-500 hover:to-[#195933] text-white text-[10px] font-black uppercase tracking-widest rounded-xl cursor-pointer disabled:opacity-50"
                  >
                    {updateCouponMutation.isPending ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Coupon Modal */}
      <AnimatePresence>
        {isDeleteModalOpen && selectedCoupon && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDeleteModalOpen(false)}
              className="absolute inset-0 bg-[#050811]/85 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative z-10 w-full max-w-md p-6 sm:p-8 rounded-[28px] bg-[#0d1425] border border-slate-900 shadow-2xl text-center space-y-6"
            >
              <div className="h-14 w-14 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mx-auto mb-2">
                <Trash2 className="h-7 w-7 text-rose-455" />
              </div>
              <div className="space-y-2">
                <h3 className="text-md font-black text-white uppercase tracking-wider">
                  Delete Coupon ({selectedCoupon.code})
                </h3>
                <p className="text-xs text-slate-450 leading-relaxed">
                  Are you sure you want to permanently delete this coupon code? This action is
                  irreversible, and any bookings that use this coupon code might be affected.
                </p>
              </div>

              {/* Submit actions */}
              <div className="flex items-center justify-center gap-3 pt-2">
                <Button
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="h-10 px-5 bg-slate-950 border border-slate-900 hover:bg-slate-900 text-slate-355 text-[10px] font-black uppercase tracking-widest rounded-xl cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => deleteCouponMutation.mutate(selectedCoupon.id)}
                  disabled={deleteCouponMutation.isPending}
                  className="h-10 px-5 bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-black uppercase tracking-widest rounded-xl cursor-pointer disabled:opacity-50"
                >
                  {deleteCouponMutation.isPending ? 'Deleting...' : 'Delete Coupon'}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
