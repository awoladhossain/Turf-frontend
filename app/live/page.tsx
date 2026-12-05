'use client';
import { useSpotlight } from '@/hooks/useSpotlight';

import Magnetic from '@/components/ui/Magnetic';
import Image from 'next/image';
import gsap from 'gsap';
import {
  Clock,
  Gamepad2,
  Maximize2,
  MessageSquare,
  Play,
  Send,
  Share2,
  Tv,
  Users,
  Volume2,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import turfService from '@/services/turf.service';
import { formatSlotRange, formatSlotTime } from '@/lib/utils';
import toast from 'react-hot-toast';

// Live Match Stream Type
interface LiveMatch {
  id: string;
  title: string;
  teamA: string;
  teamB: string;
  scoreA: number;
  scoreB: number;
  time: string;
  arena: string;
  sport: 'Football' | 'Cricket';
  spectators: number;
  videoUrl: string; // simulated or actual HLS
  status: 'LIVE' | 'UPCOMING';
  logoA: string;
  logoB: string;
}

const FALLBACK_TURF_IMAGE =
  'https://images.unsplash.com/photo-1529900748604-07564a03e7a6?auto=format&fit=crop&q=80&w=800';

const EMPTY_MATCH: LiveMatch = {
  id: '',
  title: 'আজকের স্লট লোড হচ্ছে',
  teamA: 'Start',
  teamB: 'End',
  scoreA: 0,
  scoreB: 0,
  time: '',
  arena: '',
  sport: 'Football',
  spectators: 0,
  videoUrl: FALLBACK_TURF_IMAGE,
  status: 'UPCOMING',
  logoA: 'ST',
  logoB: 'EN',
};

function todayDate() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function minutes(value: string) {
  const [hour, minute] = value.slice(0, 5).split(':').map(Number);
  return hour * 60 + minute;
}

export default function LiveStreamPage() {
  const today = todayDate();
  const slotsQuery = useQuery({
    queryKey: ['live-slots', today],
    queryFn: async () => {
      const turfs = await turfService.getAllTurfs({ limit: 12 });
      const boards = await Promise.all(
        turfs.data.map(async (turf) => {
          const board = await turfService.getTurfSlots(turf.id, today);
          return board.slots
            .filter(
              (slot) =>
                !slot.isBlocked &&
                minutes(slot.endTime) > new Date().getHours() * 60 + new Date().getMinutes()
            )
            .map((slot) => ({ turf, slot }));
        })
      );
      return boards.flat();
    },
  });
  const broadcasts = useMemo<LiveMatch[]>(() => {
    const now = new Date().getHours() * 60 + new Date().getMinutes();
    return (slotsQuery.data ?? []).map(({ turf, slot }) => {
      const start = minutes(slot.startTime);
      const live = now >= start && now < minutes(slot.endTime);
      const photo =
        turf.images?.find((src) => src.includes('images.unsplash.com')) || FALLBACK_TURF_IMAGE;
      return {
        id: slot.id,
        title: turf.name,
        teamA: formatSlotTime(slot.startTime),
        teamB: slot.isBooked ? 'Booked' : 'Open',
        scoreA: 0,
        scoreB: 0,
        time: formatSlotRange(slot.startTime, slot.endTime),
        arena: `${turf.city} · ৳${Number(slot.customPrice ?? turf.pricePerHour)}`,
        sport: turf.sportType === 'CRICKET' ? 'Cricket' : 'Football',
        spectators: 0,
        videoUrl: photo,
        status: live ? 'LIVE' : 'UPCOMING',
        logoA: slot.startTime.slice(0, 2),
        logoB: slot.endTime.slice(0, 2),
      };
    });
  }, [slotsQuery.data]);
  const [pickedMatchId, setPickedMatchId] = useState('');
  const selectedMatch =
    broadcasts.find((item) => item.id === pickedMatchId) ?? broadcasts[0] ?? EMPTY_MATCH;
  const [chatMessages, setChatMessages] = useState<
    { id: number; user: string; message: string; time: string; isPremium: boolean }[]
  >([]);
  const [newMessage, setNewMessage] = useState('');

  const handleSelectMatch = (match: LiveMatch) => {
    setPickedMatchId(match.id);
    setScoreA(0);
    setScoreB(0);
  };

  // Animation Refs
  const { containerRef: pageContainerRef, handleMouseMove } = useSpotlight();
  const badgeRef = useRef<HTMLDivElement>(null);
  const subtitleRef = useRef<HTMLParagraphElement>(null);
  const mainStreamRef = useRef<HTMLDivElement>(null);
  const orbitRef = useRef<HTMLDivElement>(null);

  const [scoreA, setScoreA] = useState(0);
  const [scoreB, setScoreB] = useState(0);

  // --- GSAP Entrance Animation Setup ---
  useEffect(() => {
    const ctx = gsap.context(() => {
      const elementsToClean = [];
      if (badgeRef.current) elementsToClean.push(badgeRef.current);
      if (subtitleRef.current) elementsToClean.push(subtitleRef.current);

      if (elementsToClean.length > 0) {
        gsap.set(elementsToClean, { opacity: 0, y: 20 });
      }

      const charAnims = pageContainerRef.current?.querySelectorAll('.char-anim');
      if (charAnims && charAnims.length > 0) {
        gsap.set(charAnims, { opacity: 0, y: 35, rotateX: -30, transformOrigin: 'top center' });
      }

      if (mainStreamRef.current) {
        gsap.set(mainStreamRef.current, { opacity: 0, y: 30 });
      }

      const tl = gsap.timeline({ defaults: { ease: 'power3.out', duration: 1 } });

      if (badgeRef.current) {
        tl.to(badgeRef.current, { opacity: 1, y: 0, duration: 0.6 });
      }

      if (charAnims && charAnims.length > 0) {
        tl.to(
          charAnims,
          {
            opacity: 1,
            y: 0,
            rotateX: 0,
            stagger: 0.012,
            duration: 0.8,
            ease: 'power4.out',
          },
          '-=0.4'
        );
      }

      if (subtitleRef.current) {
        tl.to(subtitleRef.current, { opacity: 1, y: 0, duration: 0.6 }, '-=0.4');
      }

      if (mainStreamRef.current) {
        tl.to(
          mainStreamRef.current,
          { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' },
          '-=0.3'
        );
      }

      if (orbitRef.current) {
        gsap.to(orbitRef.current, {
          y: '+=20',
          x: '-=20',
          duration: 10,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      }
    }, pageContainerRef);

    return () => ctx.revert();
  }, []);
  // Submit chat message handler
  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const msg = {
      id: Date.now(),
      user: 'You',
      message: newMessage.trim(),
      time: selectedMatch.time || 'now',
      isPremium: false,
    };

    setChatMessages((prev) => [...prev, msg]);
    setNewMessage('');
  };

  // Copy streaming share link
  const handleShareLink = () => {
    const link = `${window.location.origin}/live?match=${selectedMatch.id}`;
    navigator.clipboard.writeText(link);
    toast.success('Stream link copied! Share it with your squad on Messenger / WhatsApp.', {
      duration: 4000,
      icon: '🔗',
    });
  };

  // Title split helper
  const render3DLetters = (line: string, customClass: string = '') => {
    return line.split('').map((char, index) => (
      <span
        key={index}
        className={`char-anim inline-block hover:text-emerald-400 transition-all duration-200 cursor-default ${customClass}`}
        style={{ perspective: '1000px', display: char === ' ' ? 'inline' : 'inline-block' }}
      >
        {char === ' ' ? '\u00A0' : char}
      </span>
    ));
  };

  return (
    <div
      ref={pageContainerRef}
      onMouseMove={handleMouseMove}
      className="min-h-screen w-full bg-[#050811] font-jakarta text-white py-16 px-4 sm:px-6 lg:px-8 relative overflow-hidden select-none"
      style={
        {
          '--spotlight-x': '50%',
          '--spotlight-y': '50%',
        } as React.CSSProperties
      }
    >
      {/* 🌌 High-Performance Grid and Spotlight Mask */}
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
            'radial-gradient(550px circle at var(--spotlight-x) var(--spotlight-y), rgba(16,185,129,0.06), transparent 50%)',
        }}
      />

      {/* Floating Neon Background Orbits */}
      <div
        ref={orbitRef}
        className="absolute top-10 left-1/3 -translate-x-1/2 w-[450px] h-[450px] bg-emerald-500/5 blur-[125px] rounded-full pointer-events-none will-change-transform"
      />
      <div className="absolute bottom-20 right-1/4 translate-x-1/2 w-[500px] h-[500px] bg-teal-500/5 blur-[140px] rounded-full pointer-events-none" />

      <div className="max-w-6xl mx-auto space-y-16 relative z-10">
        {/* ================= HEADER SECTION ================= */}
        <header className="text-center space-y-5 max-w-2xl mx-auto flex flex-col items-center">
          <div ref={badgeRef} className="will-change-transform">
            <Magnetic range={20} actionStrength={0.15}>
              <div
                className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase tracking-widest px-4.5 py-2 rounded-full backdrop-blur-md shadow-sm cursor-pointer hover:bg-emerald-500/15 transition-all duration-300"
                data-cursor-text="BROADCAST"
              >
                <Tv className="h-3 w-3 text-emerald-450" />
                <span>Live Arena Broadcast</span>
              </div>
            </Magnetic>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.12] text-white will-change-transform">
            <div>{render3DLetters('Live Stream & ')}</div>
            <div className="mt-1">
              <span
                className="cursor-pointer drop-shadow-[0_4px_20px_rgba(52,211,153,0.25)]"
                data-cursor-text="STREAM"
              >
                {render3DLetters(
                  'Arena Broadcasting',
                  'text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-emerald-300 to-teal-400'
                )}
              </span>
            </div>
          </h1>

          <p
            ref={subtitleRef}
            className="text-slate-400 text-xs sm:text-sm max-w-xl leading-relaxed font-medium will-change-transform"
          >
            টার্ফবুক অ্যারেনা থেকে সরাসরি সম্প্রচারিত হওয়া ফুটবল ও ক্রিকেট ম্যাচগুলো কোনো বাফারিং
            ছাড়াই উপভোগ করুন। আপনার বন্ধুদের সাথে লিংক শেয়ার করুন এবং লাইভ চ্যাট লবিতে আড্ডা দিন!
            <span className="text-white font-bold"> নো টেনশন, জাস্ট প্লে!</span>
          </p>
        </header>

        {/* ================= MAIN STREAM LAYOUT ================= */}
        <div ref={mainStreamRef} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Block: Sleek Video Player & Scoreboard (8 Columns) */}
          <div className="lg:col-span-8 flex flex-col space-y-5">
            {/* 🖥️ High-End Video Player Console */}
            <div className="relative aspect-video w-full rounded-3xl overflow-hidden bg-slate-950 border border-slate-900 shadow-2xl flex flex-col justify-between p-4 group">
              {/* Aspect Ratio Image Overlay placeholder (Simulated high-end stream stream) */}
              <div className="absolute inset-0 z-0">
                <div className="absolute inset-0 bg-[#050811]/40 group-hover:bg-[#050811]/10 transition-colors duration-300 pointer-events-none z-10" />
                <Image
                  src={selectedMatch.videoUrl}
                  alt={selectedMatch.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 800px"
                  className="w-full h-full object-cover pointer-events-none"
                />
              </div>

              {/* Player Top Interface: Live scoreboard overlay */}
              <div className="relative z-20 flex justify-between items-center w-full">
                {/* Blinking Live Badge */}
                {selectedMatch.status === 'LIVE' ? (
                  <div className="flex items-center gap-2 bg-rose-600 border border-rose-500 text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full text-white animate-pulse">
                    <span className="h-1.5 w-1.5 rounded-full bg-white animate-ping" />
                    <span>Slot on now</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 bg-[#0d1425]/80 backdrop-blur-md border border-slate-800 text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full text-slate-400">
                    <Clock className="h-3 w-3 text-emerald-450" />
                    <span>Today&apos;s slot</span>
                  </div>
                )}

                {/* Scoreboard overlay */}
                {selectedMatch.status === 'LIVE' && (
                  <div className="flex items-center bg-[#050811]/90 backdrop-blur-md border border-slate-800 rounded-full px-4.5 py-1.5 shadow-[0_5px_15px_rgba(0,0,0,0.5)] font-mono">
                    <div className="flex items-center gap-2 text-xs font-black text-white">
                      <span>{selectedMatch.teamA}</span>
                      <span className="bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded text-emerald-400">
                        {scoreA}
                      </span>
                      <span className="text-slate-600">:</span>
                      <span className="bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded text-emerald-400">
                        {scoreB}
                      </span>
                      <span>{selectedMatch.teamB}</span>
                    </div>

                    <div className="h-4 w-px bg-slate-800 mx-3" />

                    <div className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                      <Clock
                        className="h-3 w-3 text-emerald-400 animate-spin"
                        style={{ animationDuration: '8s' }}
                      />
                      <span>{selectedMatch.time || '—'}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Player Center: Custom big Play overlay for Upcoming or idle stream */}
              {selectedMatch.status === 'UPCOMING' && (
                <div className="relative z-20 flex flex-col items-center justify-center text-center space-y-3.5 bg-[#050811]/70 backdrop-blur-md p-6 rounded-2xl max-w-sm mx-auto shadow-2xl border border-slate-850">
                  <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-full animate-bounce">
                    <Gamepad2 className="h-6 w-6" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-white">{selectedMatch.title}</h4>
                    <p className="text-[10px] text-slate-400 font-semibold mt-1">
                      {selectedMatch.time || 'সময়'} · {selectedMatch.teamB} · {selectedMatch.arena}
                    </p>
                  </div>
                </div>
              )}

              {/* Player Bottom: Custom play controls hud */}
              <div className="relative z-20 flex justify-between items-center w-full bg-gradient-to-t from-[#050811] to-transparent p-3.5 pt-10 rounded-b-3xl">
                {/* Left controls */}
                <div className="flex items-center gap-3">
                  <button className="p-2 bg-[#050811]/80 backdrop-blur-md border border-slate-850 hover:border-slate-800 text-emerald-400 rounded-lg transition-all">
                    <Play className="h-3.5 w-3.5 fill-emerald-400 text-emerald-400" />
                  </button>

                  <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-slate-400 bg-[#050811]/80 backdrop-blur-md border border-slate-850 px-2.5 py-1.5 rounded-lg">
                    <Users className="h-3 w-3 text-emerald-400" />
                    <span>{selectedMatch.time || 'No slot selected'}</span>
                  </div>
                </div>

                {/* Right controls */}
                <div className="flex items-center gap-3">
                  <button className="p-2 bg-[#050811]/80 backdrop-blur-md border border-slate-850 hover:border-slate-800 text-slate-400 hover:text-white rounded-lg transition-all">
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                  <button className="p-2 bg-[#050811]/80 backdrop-blur-md border border-slate-850 hover:border-slate-800 text-slate-400 hover:text-white rounded-lg transition-all text-[9px] font-black uppercase tracking-wider px-2.5">
                    1080p HD
                  </button>
                  <button className="p-2 bg-[#050811]/80 backdrop-blur-md border border-slate-850 hover:border-slate-800 text-slate-400 hover:text-white rounded-lg transition-all">
                    <Maximize2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Scorecard Ticker and Stats section */}
            <div className="p-5.5 rounded-3xl bg-[#0d1425]/15 border border-slate-900 flex flex-col justify-between space-y-4">
              <div className="flex justify-between items-center pb-3.5 border-b border-slate-850/65">
                <div className="space-y-1">
                  <span className="text-[8px] font-black uppercase tracking-widest text-slate-500">
                    Dhaka Sports Broadcasting Service
                  </span>
                  <h3 className="text-sm font-black text-white">{selectedMatch.title}</h3>
                  <p className="text-[10px] text-slate-400 font-semibold">
                    📍 Arena: {selectedMatch.arena} | Sport: {selectedMatch.sport}
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={handleShareLink}
                    className="h-9 px-4 rounded-xl bg-[#050811] border border-slate-850 hover:border-emerald-500/20 text-slate-350 hover:text-white font-bold text-[9px] uppercase tracking-widest flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
                    data-cursor-text="SHARE"
                  >
                    <Share2 className="h-3.5 w-3.5 text-emerald-450" />
                    <span>Share Match Link</span>
                  </button>
                </div>
              </div>

              {/* Match description details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[11px] sm:text-xs text-slate-400 font-semibold leading-relaxed pt-1">
                <div className="space-y-2">
                  <p>
                    আজকের খোলা ও বুক করা স্লট এখানে দেখা যাচ্ছে। স্কোর বা ভিডিও স্ট্রিমের আলাদা
                    সার্ভিস নেই।
                  </p>
                  <p>
                    {selectedMatch.title} · {selectedMatch.time || 'একটা স্লট বেছে নিন'} ·{' '}
                    {selectedMatch.teamB}
                  </p>
                </div>

                {/* Simulated match events block */}
                <div className="bg-[#050811] p-4.5 rounded-2xl border border-slate-850 space-y-2.5">
                  <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block">
                    Match Events Ticker
                  </span>
                  <div className="space-y-2 font-mono text-[9px]">
                    <div className="flex justify-between text-emerald-400">
                      <span>{selectedMatch.time || 'No slot'}</span>
                      <span>{selectedMatch.teamB || '—'}</span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                      <span>{selectedMatch.arena || 'Turf'}</span>
                      <span>{selectedMatch.sport}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Block: Golang Sync Live Chat Lobby (4 Columns) */}
          <div className="lg:col-span-4 flex flex-col justify-between bg-[#0d1425]/15 border border-slate-900 rounded-3xl p-5.5 space-y-4 relative overflow-hidden h-[480px]">
            <div className="absolute right-0 top-0 w-32 h-32 bg-emerald-500/5 blur-[50px] rounded-full pointer-events-none" />

            <div className="space-y-3.5">
              {/* Tab options inside chat */}
              <div className="flex justify-between items-center pb-2 border-b border-slate-850/65">
                <div className="flex items-center gap-1.5 text-xs font-black text-white">
                  <MessageSquare className="h-4 w-4 text-emerald-400" />
                  <span>Match Chat Lobby</span>
                </div>

                <span className="text-[8px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded animate-pulse">
                  This screen only
                </span>
              </div>
            </div>

            {/* Chat message listing window */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-1 scrollbar-thin scrollbar-thumb-slate-850">
              {chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`p-3.5 rounded-xl border space-y-1 transition-all ${
                    msg.user === 'You'
                      ? 'bg-emerald-500/5 border-emerald-500/20 shadow-sm'
                      : msg.user === 'TurfBook Broadcast'
                        ? 'bg-amber-500/5 border-amber-500/20 animate-pulse'
                        : 'bg-[#050811]/60 border-slate-850'
                  }`}
                >
                  <div className="flex justify-between items-center text-[9px] font-bold text-slate-500 uppercase tracking-widest">
                    <span
                      className={`font-black ${msg.isPremium ? 'text-emerald-400' : 'text-slate-350'}`}
                    >
                      {msg.user} {msg.isPremium && '⭐'}
                    </span>
                    <span>{msg.time}</span>
                  </div>
                  <p
                    className={`text-[10px] leading-relaxed font-semibold ${msg.user === 'TurfBook Broadcast' ? 'text-white font-bold' : 'text-slate-400'}`}
                  >
                    {msg.message}
                  </p>
                </div>
              ))}
            </div>

            {/* Submit message input field */}
            <form
              onSubmit={handleSendMessage}
              className="flex gap-2 bg-[#050811] p-1.5 rounded-xl border border-slate-850"
            >
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="চ্যাট এ আপনার বার্তা..."
                className="flex-grow bg-transparent outline-none text-[11px] font-semibold text-white px-2.5"
              />
              <button
                type="submit"
                className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl hover:bg-emerald-500/20 transition-all cursor-pointer flex items-center justify-center"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>

        {/* ================= ACTIVE DHAKA CHANNELS CAROUSEL ================= */}
        <section className="space-y-6">
          <div className="flex items-center gap-1.5 text-xs font-black text-white uppercase tracking-widest border-b border-slate-900/60 pb-3">
            <Gamepad2 className="h-4 w-4 text-emerald-400 animate-pulse" />
            <span>Today&apos;s slots</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {slotsQuery.isLoading && (
              <p className="text-sm text-slate-400">আজকের স্লট লোড হচ্ছে।</p>
            )}
            {!slotsQuery.isLoading && broadcasts.length === 0 && (
              <p className="text-sm text-slate-400">আজকের বাকি স্লট নেই।</p>
            )}
            {broadcasts.map((broadcast) => {
              const isSelected = selectedMatch.id === broadcast.id;
              return (
                <div
                  key={broadcast.id}
                  onClick={() => handleSelectMatch(broadcast)}
                  className={`p-4.5 rounded-2xl border transition-all duration-300 cursor-pointer flex items-center gap-4 ${
                    isSelected
                      ? 'bg-emerald-500/5 border-emerald-500/20 shadow-md scale-102'
                      : 'bg-[#0d1425]/15 border-slate-900 hover:border-slate-800'
                  }`}
                >
                  {/* Aspect ratio thumb */}
                  <div className="aspect-[4/3] w-20 rounded-xl overflow-hidden bg-slate-900 relative flex-shrink-0">
                    <Image
                      src={broadcast.videoUrl}
                      alt={broadcast.title}
                      fill
                      sizes="80px"
                      className="w-full h-full object-cover"
                    />

                    {broadcast.status === 'LIVE' && (
                      <div className="absolute top-1 left-1 bg-rose-600 text-[6px] font-black uppercase px-1 py-0.5 rounded text-white animate-pulse">
                        LIVE
                      </div>
                    )}
                  </div>

                  {/* Broadcast Details details */}
                  <div className="space-y-1 flex-1 overflow-hidden">
                    <span className="text-[7px] font-black uppercase tracking-widest text-emerald-500/80 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/15">
                      {broadcast.arena}
                    </span>
                    <h4 className="text-[11px] font-black text-white truncate">
                      {broadcast.title}
                    </h4>
                    <p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1">
                      {broadcast.status === 'LIVE' ? (
                        <>
                          <Users className="h-2.5 w-2.5 text-emerald-400" />
                          <span>{broadcast.time}</span>
                        </>
                      ) : (
                        <>
                          <Clock className="h-2.5 w-2.5 text-slate-650" />
                          <span>{broadcast.teamB}</span>
                        </>
                      )}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
