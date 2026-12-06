'use client';
import { useSpotlight } from '@/hooks/useSpotlight';

import { Button } from '@/components/ui/button';
import Magnetic from '@/components/ui/Magnetic';
import { useAuth } from '@/hooks/useAuth';
import turfService from '@/services/turf.service';
import bookingService from '@/services/booking.service';
import couponService from '@/services/coupon.service';
import reviewService from '@/services/review.service';
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { ApiError } from '@/types/api.types';
import gsap from 'gsap';
import {
  ArrowRight,
  BadgeInfo,
  Calendar,
  ChevronLeft,
  Clock,
  DollarSign,
  MapPin,
  PenSquare,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '@/services/api';
import ownerService from '@/services/owner.service';
import { formatSlotRange, formatSlotTime } from '@/lib/utils';

const generateDateOptions = () => {
  const dates = [];
  const today = new Date();
  for (let i = 0; i < 7; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);

    const isoDate = date.toISOString().split('T')[0];
    const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
    const dayNum = date.getDate();
    const monthName = date.toLocaleDateString('en-US', { month: 'short' });

    dates.push({
      iso: isoDate,
      dayName,
      dayNum,
      monthName,
      label: i === 0 ? 'Today' : `${dayName}, ${monthName} ${dayNum}`,
    });
  }
  return dates;
};

export default function TurfDetailPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isAuthenticated, user } = useAuth();

  // Generate date options for the next 7 days
  const dateOptions = useMemo(() => generateDateOptions(), []);

  // Form & Selection States
  const [selectedDate, setSelectedDate] = useState<string>(() => dateOptions[0]?.iso || '');
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [payProvider, setPayProvider] = useState('BKASH');
  const [senderNumber, setSenderNumber] = useState('');
  const [trxId, setTrxId] = useState('');
  const [advance, setAdvance] = useState('');
  const [couponCode, setCouponCode] = useState<string>('');
  const [isValidatingCoupon, setIsValidatingCoupon] = useState<boolean>(false);
  const [appliedCoupon, setAppliedCoupon] = useState<
    import('@/types/coupon.types').ValidateCouponResponse | null
  >(null);

  // Reset applied coupon when slot or date changes to avoid synchronous setState inside useEffect
  const [prevSlotId, setPrevSlotId] = useState(selectedSlotId);
  const [prevDate, setPrevDate] = useState(selectedDate);
  if (selectedSlotId !== prevSlotId || selectedDate !== prevDate) {
    setPrevSlotId(selectedSlotId);
    setPrevDate(selectedDate);
    if (appliedCoupon) {
      setAppliedCoupon(null);
    }
  }

  // Refs for animations
  const { containerRef: pageContainerRef, handleMouseMove } = useSpotlight();
  const contentGridRef = useRef<HTMLDivElement>(null);
  const orbitRef = useRef<HTMLDivElement>(null);

  // 1. Fetch live turf details & available slots for the selected date
  const {
    data: slotsData,
    isLoading,
    isFetching,
    error,
  } = useQuery({
    queryKey: ['turf-slots', id, selectedDate],
    queryFn: () => turfService.getTurfSlots(id, selectedDate),
    enabled: !!id && !!selectedDate,
    retry: 1,
    placeholderData: keepPreviousData,
  });

  const turf = slotsData?.turf;
  const slots = slotsData?.slots || [];

  // Fetch reviews for the turf
  const { data: payNumbers } = useQuery({
    queryKey: ['turf-pay-numbers', id],
    queryFn: () => ownerService.paymentMethods(id, false),
    enabled: !!id,
  });
  const paymentNumbers = Array.isArray(payNumbers) ? payNumbers : [];

  const { data: reviewsData } = useQuery({
    queryKey: ['turf-reviews', id],
    queryFn: () => reviewService.getReviewsForTurf(id, 1, 50),
    enabled: !!id,
  });

  const reviewsList = reviewsData?.data || [];
  const reviewsCount = reviewsData?.meta?.total || 0;
  const averageRating = useMemo(() => {
    if (reviewsList.length === 0) return '0.0';
    const totalRating = reviewsList.reduce((acc, r) => acc + r.rating, 0);
    return (totalRating / reviewsList.length).toFixed(1);
  }, [reviewsList]);

  // Setup GSAP entrance animations for details page once loaded
  const isInitialLoad = !isLoading && !!turf;
  useEffect(() => {
    if (!isInitialLoad) return;

    const ctx = gsap.context(() => {
      // Set initial state
      gsap.set('.animate-fade', { opacity: 0, y: 25 });

      // Stagger entrance timeline
      gsap.to('.animate-fade', {
        opacity: 1,
        y: 0,
        stagger: 0.08,
        duration: 0.6,
        ease: 'power2.out',
      });

      // Continuous float animation for floating orb
      gsap.to(orbitRef.current, {
        y: '+=20',
        x: '-=15',
        duration: 8,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
    }, pageContainerRef);

    return () => ctx.revert();
  }, [isInitialLoad]);

  // TanStack Query Mutation: CREATE BOOKING
  const bookingMutation = useMutation({
    mutationFn: (dto: {
      turfId: string;
      slotId: string;
      date: string;
      notes?: string;
      couponCode?: string;
      paymentProvider?: string;
      senderNumber?: string;
      transactionId?: string;
      advanceAmount?: number;
    }) => bookingService.createBooking(dto),
    onSuccess: (_data, variables) => {
      toast.success(
        variables.paymentProvider === 'CASH'
          ? 'Slot booked. Pay cash when you arrive at the turf.'
          : 'Slot reserved. The turf will confirm your payment.'
      );
      router.push('/dashboard');
    },
    onError: (error: AxiosError<ApiError>) => {
      const message = error?.response?.data?.message || 'Failed to reserve booking. Try again!';
      toast.error(message);
    },
  });

  // Handle booking process
  const requestMutation = useMutation({
    mutationFn: () =>
      ownerService.requestSlot(id, {
        slotId: selectedSlotId,
        date: selectedDate,
        customerName: guestName.trim(),
        customerPhone: guestPhone.trim(),
        notes: notes || undefined,
        ...paymentFields(),
      }),
    onSuccess: () => {
      toast.success('Request sent. The turf will confirm this slot.');
      setGuestName('');
      setGuestPhone('');
      setSenderNumber('');
      setTrxId('');
      setAdvance('');
      setSelectedSlotId('');
      queryClient.invalidateQueries({ queryKey: ['turf-slots', id] });
    },
    onError: (error: AxiosError<ApiError>) => {
      toast.error(error?.response?.data?.message || 'Could not send the request.');
    },
  });

  const paymentFields = () => {
    if (payProvider === 'CASH') {
      return { paymentProvider: 'CASH' as const };
    }
    const advanceAmount = advance.trim() ? Number(advance) : undefined;
    return {
      paymentProvider: payProvider,
      senderNumber: senderNumber.trim() || undefined,
      transactionId: trxId.trim() || undefined,
      advanceAmount: Number.isFinite(advanceAmount) ? advanceAmount : undefined,
    };
  };

  const handleBooking = () => {
    if (!selectedSlotId) {
      toast.error('Please select a slot to book!');
      return;
    }
    if (advance.trim() && Number(advance) < 0) {
      toast.error('Advance cannot be negative.');
      return;
    }
    if (payProvider !== 'CASH' && !trxId.trim()) {
      toast.error('Add the TrxID from the payment you sent.');
      return;
    }
    if (!isAuthenticated) {
      if (guestName.trim().length < 2 || !guestPhone.trim()) {
        toast.error('Add your name and phone so the turf can confirm.');
        return;
      }
      requestMutation.mutate();
      return;
    }
    bookingMutation.mutate({
      turfId: id,
      slotId: selectedSlotId,
      date: selectedDate,
      notes: notes || undefined,
      couponCode: appliedCoupon ? couponCode : undefined,
      ...paymentFields(),
    });
  };

  // Sport type display mapping helper
  const sportTypeDetails = useMemo(() => {
    if (!turf) return { label: 'Football', icon: Trophy };
    if (turf.sportType === 'CRICKET') return { label: 'Cricket', icon: Trophy };
    if (turf.sportType === 'BOTH') return { label: 'Football & Cricket', icon: Trophy };
    return { label: 'Football', icon: Trophy };
  }, [turf]);

  // Fallback high-quality image provider
  const displayImage = useMemo(() => {
    if (!turf) return '';
    const fallbackImage =
      turf.sportType === 'CRICKET'
        ? 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&q=80&w=800'
        : turf.sportType === 'BOTH'
          ? 'https://images.unsplash.com/photo-1510563800743-aed2364902b8?auto=format&fit=crop&q=80&w=800'
          : 'https://images.unsplash.com/photo-1529900748604-07564a03e7a6?auto=format&fit=crop&q=80&w=800';

    return turf.images && turf.images.length > 0 && !turf.images[0].includes('example.com')
      ? turf.images[0]
      : fallbackImage;
  }, [turf]);

  const selectedSlotDetails = useMemo(() => {
    return slots.find((s) => s.id === selectedSlotId);
  }, [selectedSlotId, slots]);

  const durationHours = useMemo(() => {
    if (!selectedSlotDetails) return 1;
    const [startH, startM] = selectedSlotDetails.startTime.split(':').map(Number);
    const [endH, endM] = selectedSlotDetails.endTime.split(':').map(Number);
    if (isNaN(startH) || isNaN(startM) || isNaN(endH) || isNaN(endM)) return 1;
    let diff = endH * 60 + endM - (startH * 60 + startM);
    if (diff < 0) diff += 24 * 60;
    return diff / 60;
  }, [selectedSlotDetails]);

  const baseBookingAmount = useMemo(() => {
    if (!selectedSlotDetails) return Number(turf?.pricePerHour) || 0;
    return Number(selectedSlotDetails.customPrice ?? turf?.pricePerHour) || 0;
  }, [selectedSlotDetails, turf]);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) {
      toast.error('Please enter a coupon code!');
      return;
    }
    if (!selectedSlotId) {
      toast.error('Please select a slot first before applying coupon!');
      return;
    }
    setIsValidatingCoupon(true);
    try {
      const result = await couponService.validateCoupon(couponCode, baseBookingAmount);
      if (result && typeof result.discount === 'number') {
        setAppliedCoupon(result);
        toast.success(`Coupon applied successfully! Saved ৳${result.discount} 🎉`);
      } else {
        toast.error('Invalid coupon code!');
        setAppliedCoupon(null);
      }
    } catch (err) {
      const msg = getErrorMessage(err);
      toast.error(msg);
      setAppliedCoupon(null);
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  // --- Loader State ---
  if (isLoading) {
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

        <div className="relative flex flex-col items-center gap-4">
          <div className="h-10 w-10 rounded-full border-2 border-emerald-500/20 border-t-emerald-400 animate-spin" />
          <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 animate-pulse">
            Retrieving Arena details...
          </p>
        </div>
      </div>
    );
  }

  // --- Error State ---
  if (error || !turf) {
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

        <div className="relative z-10 text-center space-y-6 max-w-md p-8 rounded-[32px] bg-[#0d1425]/30 border border-slate-900 backdrop-blur-3xl shadow-2xl">
          <div className="h-14 w-14 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mx-auto mb-4">
            <BadgeInfo className="h-7 w-7 text-rose-400" />
          </div>
          <h2 className="text-xl font-black text-white">Arena Not Found</h2>
          <p className="text-xs text-slate-400 font-semibold leading-relaxed">
            The requested arena profile could not be retrieved. It may have been unlisted or is
            currently undergoing maintenance.
          </p>
          <Magnetic range={15} actionStrength={0.2}>
            <Button
              onClick={() => router.push('/turfs')}
              className="w-full h-11 bg-gradient-to-r from-emerald-600 to-[#1e6b3e] hover:from-emerald-500 hover:to-[#195933] text-white font-bold text-xs uppercase tracking-wider rounded-xl cursor-pointer active:scale-95 transition-all shadow-lg"
            >
              Return to Hub
            </Button>
          </Magnetic>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={pageContainerRef}
      onMouseMove={handleMouseMove}
      className="min-h-screen w-full bg-[#050811] font-jakarta text-white py-24 px-4 sm:px-6 lg:px-8 relative overflow-hidden select-none"
      style={
        {
          '--spotlight-x': '50%',
          '--spotlight-y': '50%',
        } as React.CSSProperties
      }
    >
      {/* 🌌 High-Performance Grid & Spotlight (Matches page.tsx theme) */}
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
            'radial-gradient(450px circle at var(--spotlight-x) var(--spotlight-y), rgba(16,185,129,0.05), transparent 50%)',
        }}
      />

      {/* Floating Animated Neon Orbit */}
      <div
        ref={orbitRef}
        className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[450px] h-[450px] bg-emerald-500/5 blur-[120px] rounded-full pointer-events-none will-change-transform"
      />

      <div className="max-w-6xl mx-auto space-y-8 relative z-10">
        {/* Back Link */}
        <div className="animate-fade">
          <Link
            href="/turfs"
            className="inline-flex items-center gap-1 text-[10px] font-black text-slate-500 uppercase tracking-widest hover:text-emerald-400 transition-colors duration-300"
          >
            <ChevronLeft className="h-4 w-4" />
            Back to Arenas Hub
          </Link>
        </div>

        {/* Layout Grid */}
        <div ref={contentGridRef} className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Left Column (2 Cols): Details, Specs, Images */}
          <div className="lg:col-span-2 space-y-6">
            {/* Banner Section */}
            <div className="animate-fade relative h-72 sm:h-96 w-full rounded-3xl overflow-hidden border border-slate-900 bg-slate-950 shadow-2xl">
              {/* Owner photo links are not limited to the Next image host list. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={displayImage}
                alt={turf.name}
                className="h-full w-full object-cover opacity-80"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />

              {/* Rating & Sport Badges on Banner */}
              <div className="absolute bottom-6 left-6 right-6 flex flex-wrap items-end justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[8px] font-black text-emerald-400 uppercase tracking-widest bg-emerald-500/10 px-2.5 py-1 rounded-md border border-emerald-500/20 backdrop-blur-md">
                      <Trophy className="h-3 w-3" />
                      {sportTypeDetails.label}
                    </span>
                    <span className="text-[8px] font-black text-slate-400 bg-slate-950/60 backdrop-blur-md px-2.5 py-1 rounded-md border border-slate-800">
                      Active Arena
                    </span>
                    {user?.role === 'ADMIN' && (
                      <Link
                        href={`/admin/turfs/edit/${id}`}
                        className="text-[8px] font-black text-amber-450 bg-amber-500/15 hover:bg-amber-500/25 px-2.5 py-1 rounded-md border border-amber-500/30 backdrop-blur-md flex items-center gap-1 transition-all select-none cursor-pointer"
                      >
                        <PenSquare className="h-3 w-3 text-amber-350" />
                        Edit Settings (Admin)
                      </Link>
                    )}
                  </div>

                  <h1 className="text-xl sm:text-3xl font-black text-white tracking-tight drop-shadow-md">
                    {turf.name}
                  </h1>
                </div>

                <div className="bg-slate-950/60 backdrop-blur-md px-3.5 py-1.5 rounded-xl border border-slate-800 flex items-center gap-1.5 shadow-lg select-none">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  <div className="text-right">
                    <p className="text-xs font-black text-white leading-none">
                      {reviewsList.length > 0 ? averageRating : 'N/A'}
                    </p>
                    <p className="text-[8px] font-bold text-slate-500 leading-none mt-0.5">
                      {reviewsCount} {reviewsCount === 1 ? 'review' : 'reviews'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* General Description */}
            <div className="animate-fade bg-[#0d1425]/20 backdrop-blur-2xl rounded-3xl border border-slate-900 p-6 sm:p-8 space-y-4">
              <h2 className="text-xs font-black text-emerald-400 uppercase tracking-widest flex items-center gap-2">
                <Sparkles className="h-4 w-4" />
                About The Arena
              </h2>
              <p className="text-xs sm:text-sm text-slate-450 leading-relaxed font-semibold">
                {turf.description ||
                  'Experience TurfBook premium sports complex in Dhaka. Our arena features state-of-the-art facilities, high-performance artificial shock-absorbent grass turf, and professional floodlights. Excellent location, ideal for friends, match practices, and club leagues.'}
              </p>

              <div className="h-[1px] bg-slate-900/80 my-2" />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-bold text-slate-400">
                <div className="flex items-start gap-2.5">
                  <MapPin className="h-4.5 w-4.5 text-slate-650 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-wider leading-none">
                      Address
                    </p>
                    <p className="text-white font-semibold leading-relaxed mt-1">
                      {turf.address}, {turf.city}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Clock className="h-4.5 w-4.5 text-slate-650 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-wider leading-none">
                      Operational Hours
                    </p>
                    <p className="text-white font-semibold leading-relaxed mt-1">
                      {formatSlotRange(turf.openTime, turf.closeTime)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Booking Scheduler (Interactive Date & Slot Selection) */}
            <div className="animate-fade bg-[#0d1425]/20 backdrop-blur-2xl rounded-3xl border border-slate-900 p-6 sm:p-8 space-y-6">
              <div className="space-y-1">
                <h2 className="text-xs font-black text-emerald-400 uppercase tracking-widest flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Select Booking Schedule
                </h2>
                <p className="text-[10px] text-slate-500 font-semibold">
                  Pick a convenient day and choose from available 2-hour game times.
                </p>
              </div>

              {/* Horizontal sliding date picker */}
              <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none select-none">
                {dateOptions.map((opt) => {
                  const isSelected = selectedDate === opt.iso;
                  return (
                    <button
                      key={opt.iso}
                      onClick={() => {
                        setSelectedDate(opt.iso);
                        setSelectedSlotId(''); // Reset slot selection when date changes
                      }}
                      className={`flex-shrink-0 w-20 py-2.5 rounded-xl flex flex-col items-center justify-center gap-1 transition-all duration-300 border cursor-pointer ${
                        isSelected
                          ? 'bg-gradient-to-br from-emerald-600 to-[#1e6b3e] border-emerald-500/20 text-white shadow-lg'
                          : 'bg-[#050811] border-slate-900 text-slate-400 hover:text-white hover:border-slate-800'
                      }`}
                    >
                      <span className="text-[9px] font-black uppercase tracking-wider opacity-70">
                        {opt.dayName}
                      </span>
                      <span className="text-base font-black leading-none">{opt.dayNum}</span>
                      <span className="text-[8px] font-bold opacity-60">{opt.monthName}</span>
                    </button>
                  );
                })}
              </div>

              {/* Grid of slots */}
              <div className="space-y-3 pt-2">
                <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block">
                  Available Slots
                </label>

                <div className="relative">
                  {isFetching && (
                    <div className="absolute inset-0 bg-[#050811]/60 backdrop-blur-[1px] rounded-2xl flex items-center justify-center z-10">
                      <div className="flex items-center gap-2 bg-slate-950/80 border border-slate-900 px-4 py-2 rounded-full shadow-lg">
                        <div className="h-3.5 w-3.5 rounded-full border-2 border-emerald-500/20 border-t-emerald-450 animate-spin" />
                        <span className="text-[9px] font-black uppercase tracking-widest text-emerald-400">
                          Updating slots...
                        </span>
                      </div>
                    </div>
                  )}
                  <div
                    className={`grid grid-cols-2 sm:grid-cols-3 gap-3 transition-all duration-300 ${isFetching ? 'opacity-40 pointer-events-none filter blur-[0.5px]' : ''}`}
                  >
                    {slots.map((slot) => {
                      const isSelected = selectedSlotId === slot.id;
                      const unavailable = slot.isBooked || Boolean(slot.isBlocked);

                      return (
                        <button
                          key={slot.id}
                          onClick={() => !unavailable && setSelectedSlotId(slot.id)}
                          disabled={unavailable}
                          className={`h-12 px-4 rounded-xl border flex items-center justify-between transition-all duration-300 cursor-pointer ${
                            unavailable
                              ? 'bg-[#050811]/40 border-slate-950 text-slate-600 cursor-not-allowed'
                              : isSelected
                                ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400'
                                : 'bg-[#050811] border-slate-900 text-slate-350 hover:border-slate-800 hover:text-white'
                          }`}
                        >
                          <div className="text-left leading-none">
                            <p className="text-xs font-black">{formatSlotTime(slot.startTime)}</p>
                            <p className="text-[8px] font-bold opacity-60 mt-0.5">
                              {slot.isBlocked && !slot.isBooked
                                ? 'Blocked'
                                : `until ${formatSlotTime(slot.endTime)}`}
                            </p>
                          </div>

                          <span
                            className={`h-1.5 w-1.5 rounded-full ${unavailable ? 'bg-slate-700' : isSelected ? 'bg-emerald-400 animate-pulse' : 'bg-emerald-600'}`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Reviews & Ratings Section */}
            <div className="animate-fade bg-[#0d1425]/20 backdrop-blur-2xl rounded-3xl border border-slate-900 p-6 sm:p-8 space-y-6">
              <div className="flex justify-between items-center border-b border-slate-900/60 pb-4">
                <h2 className="text-xs font-black text-emerald-400 uppercase tracking-widest flex items-center gap-2">
                  <Star className="h-4 w-4" />
                  Player Reviews & Ratings
                </h2>
                <span className="text-[10px] font-black text-slate-500 uppercase">
                  {reviewsCount} Total
                </span>
              </div>

              <div className="space-y-4 max-h-[400px] overflow-y-auto pr-1">
                {reviewsList.length > 0 ? (
                  reviewsList.map((review) => (
                    <div
                      key={review.id}
                      className="p-4 bg-slate-950/40 border border-slate-900/80 rounded-2xl space-y-2 animate-fade-in"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="text-xs font-black text-white">
                            {review.userName || review.user?.name || 'Anonymous Player'}
                          </p>
                          <p className="text-[9px] font-bold text-slate-500 mt-0.5">
                            {new Date(review.createdAt).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </p>
                        </div>
                        <div className="flex gap-0.5">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`h-3.5 w-3.5 ${
                                i < review.rating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-850'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      {review.comment && (
                        <p className="text-xs font-semibold text-slate-400 leading-relaxed italic">
                          &quot;{review.comment}&quot;
                        </p>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 space-y-2">
                    <p className="text-xs font-black text-slate-500 uppercase tracking-wider">
                      No Reviews Yet
                    </p>
                    <p className="text-[10px] text-slate-600 font-bold max-w-xs mx-auto">
                      There are no verified reviews for this arena. Play a game here to submit the
                      first review!
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Premium Booking Cart Summary */}
          <div className="lg:col-span-1 bg-[#0d1425]/20 backdrop-blur-2xl rounded-3xl border border-slate-900 p-6 space-y-6 shadow-xl lg:sticky lg:top-24 animate-fade">
            <div className="border-b border-slate-900 pb-3">
              <h2 className="text-xs font-black text-white tracking-wide uppercase flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-emerald-400" />
                Booking Summary
              </h2>
            </div>

            {/* Cart overview details */}
            <div className="space-y-4 text-xs font-bold text-slate-400">
              <div className="flex justify-between items-start py-2 border-b border-slate-900/50">
                <span className="text-slate-500">Arena</span>
                <span className="text-white text-right font-black max-w-[150px] truncate">
                  {turf.name}
                </span>
              </div>

              <div className="flex justify-between items-center py-2 border-b border-slate-900/50">
                <span className="text-slate-500">Selected Date</span>
                <span className="text-slate-200 font-semibold">
                  {selectedDate
                    ? new Date(selectedDate).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })
                    : 'Not Selected'}
                </span>
              </div>

              <div className="flex justify-between items-center py-2 border-b border-slate-900/50">
                <span className="text-slate-500">Slot Time</span>
                <span className="text-slate-200 font-semibold">
                  {selectedSlotDetails
                    ? formatSlotRange(selectedSlotDetails.startTime, selectedSlotDetails.endTime)
                    : 'Select a Slot'}
                </span>
              </div>

              <div className="flex justify-between items-center py-2 border-b border-slate-900/50">
                <span className="text-slate-500">Slot price</span>
                <span className="text-white font-black">৳{baseBookingAmount}</span>
              </div>

              {/* Coupon inputs */}
              <div className="space-y-2 pt-1">
                <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block">
                  Add Coupon Code
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="e.g. TURF20"
                    disabled={!!appliedCoupon}
                    className="w-full h-9 pl-3 pr-16 rounded-lg border border-slate-850 bg-slate-950/40 focus:border-emerald-500/25 outline-none text-xs font-semibold text-white placeholder-slate-600 disabled:opacity-60"
                  />
                  {appliedCoupon ? (
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponCode('');
                      }}
                      className="absolute right-1 top-1 h-7 px-3 text-[8px] font-black uppercase bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-md hover:bg-rose-500/15 cursor-pointer animate-fade-in"
                    >
                      Remove
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      disabled={isValidatingCoupon}
                      className="absolute right-1 top-1 h-7 px-3 text-[8px] font-black uppercase bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-md hover:bg-emerald-500/15 cursor-pointer disabled:opacity-50"
                    >
                      {isValidatingCoupon ? 'Wait...' : 'Apply'}
                    </button>
                  )}
                </div>
              </div>

              {appliedCoupon && (
                <div className="flex justify-between items-center py-2 border-b border-slate-900/50 text-[10px] font-bold">
                  <span className="text-emerald-500 flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5 animate-pulse" />
                    Coupon Applied ({couponCode.toUpperCase()})
                  </span>
                  <span className="text-emerald-400 font-bold">-৳{appliedCoupon.discount}</span>
                </div>
              )}

              {payProvider !== 'CASH' &&
                paymentNumbers.some((method) => method.provider === payProvider) && (
                  <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/40 p-3">
                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-500">
                      Send the slot price here
                    </p>
                    {paymentNumbers
                      .filter((method) => method.provider === payProvider)
                      .map((method) => (
                        <div key={method.id} className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-black text-white">{method.provider}</p>
                            <p className="text-sm font-black text-emerald-300">
                              {method.accountNumber}
                            </p>
                            {method.instruction && (
                              <p className="text-[11px] text-slate-400">{method.instruction}</p>
                            )}
                          </div>
                          {method.qrCodeUrl && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={method.qrCodeUrl}
                              alt={`${method.provider} QR`}
                              className="h-16 w-16 rounded-md bg-white object-contain"
                            />
                          )}
                        </div>
                      ))}
                  </div>
                )}

              <div className="space-y-2 pt-1">
                <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block">
                  {payProvider === 'CASH' ? 'Pay cash at the turf' : 'Payment you already sent'}
                </label>
                <select
                  value={payProvider}
                  onChange={(e) => setPayProvider(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-850 bg-slate-950/40 outline-none text-xs font-semibold text-white"
                >
                  {['BKASH', 'NAGAD', 'ROCKET', 'UPAY', 'BANK', 'CASH'].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
                {payProvider !== 'CASH' && (
                  <>
                    <input
                      value={senderNumber}
                      onChange={(e) => setSenderNumber(e.target.value)}
                      placeholder="Number you sent from"
                      className="w-full h-9 px-3 rounded-lg border border-slate-850 bg-slate-950/40 outline-none text-xs font-semibold text-white"
                    />
                    <input
                      value={trxId}
                      onChange={(e) => setTrxId(e.target.value)}
                      placeholder="TrxID"
                      className="w-full h-9 px-3 rounded-lg border border-slate-850 bg-slate-950/40 outline-none text-xs font-semibold text-white"
                    />
                    <input
                      value={advance}
                      onChange={(e) => setAdvance(e.target.value)}
                      type="number"
                      min={0}
                      placeholder="Advance amount, optional"
                      className="w-full h-9 px-3 rounded-lg border border-slate-850 bg-slate-950/40 outline-none text-xs font-semibold text-white"
                    />
                  </>
                )}
              </div>

              {!isAuthenticated && (
                <div className="space-y-2 pt-1">
                  <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block">
                    Your name and phone
                  </label>
                  <input
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Name"
                    className="w-full h-9 px-3 rounded-lg border border-slate-850 bg-slate-950/40 outline-none text-xs font-semibold text-white"
                  />
                  <input
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full h-9 px-3 rounded-lg border border-slate-850 bg-slate-950/40 outline-none text-xs font-semibold text-white"
                  />
                </div>
              )}

              {/* Notes Input field */}
              <div className="space-y-2 pt-1">
                <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block">
                  Additional Notes
                </label>
                <div className="relative">
                  <PenSquare className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Need cricket bats / football kits"
                    className="w-full h-20 pl-9 pr-3 py-2 rounded-lg border border-slate-850 bg-slate-950/40 focus:border-emerald-500/25 outline-none text-xs font-semibold text-white placeholder-slate-650 resize-none"
                  />
                </div>
              </div>

              {/* Price Calculation Row */}
              <div className="bg-[#050811] p-4 rounded-2xl border border-slate-900 mt-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[8px] font-black text-slate-550 uppercase tracking-widest">
                      Total Budget
                    </p>
                    <div className="flex items-baseline gap-1.5 mt-0.5">
                      {appliedCoupon ? (
                        <>
                          <p className="text-xl font-black text-white tracking-tight">
                            ৳{appliedCoupon.finalAmount}
                          </p>
                          <p className="text-xs text-slate-500 line-through font-bold">
                            ৳{baseBookingAmount}
                          </p>
                        </>
                      ) : (
                        <p className="text-xl font-black text-white tracking-tight">
                          ৳{baseBookingAmount}
                        </p>
                      )}
                    </div>
                  </div>

                  <span className="text-[8px] font-black uppercase text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md">
                    {durationHours} {durationHours === 1 ? 'Hour' : 'Hours'} Slot
                  </span>
                </div>
              </div>

              {/* Checkout actions */}
              <div className="pt-2">
                <Magnetic range={20} actionStrength={0.25}>
                  <Button
                    onClick={handleBooking}
                    disabled={
                      !selectedSlotId || bookingMutation.isPending || requestMutation.isPending
                    }
                    className="w-full h-11 bg-gradient-to-r from-emerald-600 to-[#1e6b3e] hover:from-emerald-500 hover:to-[#195933] text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg border border-emerald-500/10 active:scale-95 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                  >
                    <span>
                      {bookingMutation.isPending || requestMutation.isPending
                        ? 'Processing...'
                        : payProvider === 'CASH'
                          ? 'Book and pay cash'
                          : isAuthenticated
                            ? 'Proceed to Book'
                            : 'Request this slot'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Magnetic>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
