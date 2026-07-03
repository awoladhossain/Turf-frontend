'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import gsap from 'gsap';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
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
  Filter,
  CheckCircle,
  AlertTriangle,
  Clock,
  MapPin,
  FileText,
  DollarSign as PaymentIcon,
  BookOpen,
  ArrowRight,
  ShieldCheck,
  UserCheck,
  UserX,
  UserPlus,
  RefreshCw,
} from 'lucide-react';

import { useAuth } from '@/hooks/useAuth';
import adminService from '@/services/admin.service';
import { useSpotlight } from '@/hooks/useSpotlight';
import { Button } from '@/components/ui/button';
import Magnetic from '@/components/ui/Magnetic';

type TabType = 'overview' | 'users' | 'bookings' | 'turfs' | 'payments' | 'audit-logs';

export default function AdminDashboardPage() {
  const router = useRouter();
  const { isAuthenticated, user, isFetchingMe } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('overview');

  const { containerRef: pageContainerRef, handleMouseMove } = useSpotlight();
  const orbitRef = useRef<HTMLDivElement>(null);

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

                  {/* Placeholder Card for Revenue Charts (Feature 2) */}
                  <div className="bg-[#0d1425]/10 border border-slate-900 rounded-[28px] p-8 flex flex-col items-center justify-center text-center space-y-4 min-h-[300px]">
                    <div className="h-12 w-12 rounded-full bg-slate-900/80 flex items-center justify-center border border-slate-800">
                      <TrendingUp className="h-5 w-5 text-slate-450" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-sm font-black text-white uppercase tracking-wider">
                        Revenue Analytics & Trends
                      </h4>
                      <p className="text-xs text-slate-500 max-w-sm">
                        This panel displays chronological graphs tracking platform turnover, booking
                        velocity, and comparative periods.
                      </p>
                    </div>
                    <Button
                      onClick={() => setActiveTab('payments')}
                      className="h-10 bg-slate-900 border border-slate-800 hover:border-slate-700 text-emerald-400 font-bold text-xs uppercase tracking-wider px-6 rounded-xl cursor-pointer"
                    >
                      View Payments Tab
                    </Button>
                  </div>
                </motion.div>
              )}

              {/* Placeholder Card for other tabs */}
              {activeTab !== 'overview' && (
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
    </div>
  );
}
