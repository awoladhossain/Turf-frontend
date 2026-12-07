'use client';

import { useAuth } from '@/hooks/useAuth';
import { getErrorMessage } from '@/services/api';
import adminService from '@/services/admin.service';
import ownerService, { OwnerBooking, OwnedTurf } from '@/services/owner.service';
import turfService from '@/services/turf.service';
import { formatSlotTime } from '@/lib/utils';
import { Calendar } from '@/components/ui/calendar';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

const field =
  'h-11 w-full rounded-xl border border-white/10 bg-black/30 px-3 text-sm text-white outline-none scheme-dark focus:border-emerald-500/40';
const panel = 'space-y-3 rounded-3xl border border-white/10 bg-[#0b1220] p-5';

const PERMISSIONS = [
  ['VIEW_BOOKINGS', 'See bookings'],
  ['CREATE_BOOKING', 'Walk-in'],
  ['UPDATE_BOOKING', 'Confirm and payments'],
  ['CANCEL_BOOKING', 'Cancel'],
  ['EDIT_TURF', 'Edit turf and slots'],
] as const;

function localDate(offset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function customerLabel(booking: OwnerBooking) {
  return booking.customerName || booking.user?.name || 'Player';
}

const STATUS_TONE: Record<OwnerBooking['status'], string> = {
  PENDING: 'border-amber-400/30 bg-amber-400/10 text-amber-200',
  CONFIRMED: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200',
  CANCELLED: 'border-rose-400/20 bg-rose-400/10 text-rose-200',
  COMPLETED: 'border-sky-400/30 bg-sky-400/10 text-sky-200',
};

const STATUS_RANK: Record<OwnerBooking['status'], number> = {
  PENDING: 0,
  CONFIRMED: 1,
  COMPLETED: 2,
  CANCELLED: 3,
};

const CHANNEL_LABEL: Record<OwnerBooking['channel'], string> = {
  PLAYER: 'Player',
  WALK_IN: 'Walk-in',
  REQUEST: 'Request',
};

const PAYMENT_LABEL: Record<string, string> = {
  INITIATED: 'Unpaid',
  PROCESSING: 'Checking',
  PAID: 'Paid',
  FAILED: 'Failed',
  REFUNDED: 'Refunded',
};

function bookingDay(date?: string) {
  if (!date) return '';
  const day = date.slice(0, 10);
  const parsed = new Date(`${day}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return day;
  return parsed.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function toIsoDate(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function parseIsoDate(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return undefined;
  return new Date(year, month - 1, day);
}

function DateField({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = parseIsoDate(value);
  return (
    <div className="relative">
      <p className="mb-1 text-[10px] font-black uppercase tracking-widest text-slate-500">
        {label}
      </p>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex h-11 w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/30 px-3 text-left text-sm font-semibold text-white"
      >
        <span>{selected ? `${bookingDay(value)} ${selected.getFullYear()}` : 'Pick a date'}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <>
          <button
            type="button"
            aria-label="Close calendar"
            className="fixed inset-0 z-30 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div className="absolute z-40 mt-2">
            <Calendar
              mode="single"
              selected={selected}
              onSelect={(day) => {
                if (!day) return;
                onChange(toIsoDate(day));
                setOpen(false);
              }}
            />
          </div>
        </>
      )}
    </div>
  );
}

function DarkSelect({
  value,
  onChange,
  options,
  placeholder = 'Select',
  className = '',
}: {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((item) => item.value === value);
  return (
    <div className={`relative ${className}`}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="flex h-11 w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/30 px-3 text-left text-sm font-semibold text-white"
      >
        <span className={`truncate ${selected ? '' : 'text-slate-500'}`}>
          {selected?.label || placeholder}
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <>
          <button
            type="button"
            aria-label="Close list"
            className="fixed inset-0 z-30 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div className="absolute z-40 mt-2 max-h-60 w-full overflow-auto rounded-xl border border-white/10 bg-[#121a2b] p-1 shadow-[0_16px_40px_rgba(0,0,0,0.45)]">
            {options.map((item) => {
              const active = item.value === value;
              return (
                <button
                  key={item.value || 'empty'}
                  type="button"
                  onClick={() => {
                    onChange(item.value);
                    setOpen(false);
                  }}
                  className={`block w-full rounded-lg px-3 py-2 text-left text-sm font-semibold ${
                    active ? 'bg-emerald-500 text-slate-950' : 'text-slate-200 hover:bg-white/5'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export default function OwnerPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isAuthenticated, isFetchingMe, user } = useAuth();
  const [turfChoice, setTurfId] = useState('');
  const [tab, setTab] = useState<'board' | 'walkin' | 'payments' | 'people' | 'turf' | 'report'>(
    'board'
  );
  const [date, setDate] = useState(localDate());
  const [walkName, setWalkName] = useState('');
  const [walkPhone, setWalkPhone] = useState('');
  const [slotId, setSlotId] = useState('');
  const [provider, setProvider] = useState('BKASH');
  const [accountNumber, setAccountNumber] = useState('');
  const [instruction, setInstruction] = useState('');
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [customStart, setCustomStart] = useState('08:00');
  const [customEnd, setCustomEnd] = useState('09:00');
  const [customPrice, setCustomPrice] = useState('');
  const [salaryEmployeeId, setSalaryEmployeeId] = useState('');
  const [leaveEmployeeId, setLeaveEmployeeId] = useState('');
  const [leaveStart, setLeaveStart] = useState(localDate());
  const [leaveEnd, setLeaveEnd] = useState(localDate());
  const [leaveType, setLeaveType] = useState('CASUAL');
  const [staffPhone, setStaffPhone] = useState('');
  const [employeeName, setEmployeeName] = useState('');
  const [employeePhone, setEmployeePhone] = useState('');
  const [employeeRole, setEmployeeRole] = useState('Groundskeeper');
  const [employeePay, setEmployeePay] = useState('15000');
  const [detailEmployeeId, setDetailEmployeeId] = useState('');
  const [detailSalaryId, setDetailSalaryId] = useState('');
  const [detailLeaveId, setDetailLeaveId] = useState('');
  const [editingEmployeeId, setEditingEmployeeId] = useState<string | null>(null);
  const [editingMethodId, setEditingMethodId] = useState<string | null>(null);
  const [staffPerms, setStaffPerms] = useState<string[]>([
    'VIEW_BOOKINGS',
    'CREATE_BOOKING',
    'UPDATE_BOOKING',
  ]);
  const [generateDays, setGenerateDays] = useState('7');
  const [salaryBonus, setSalaryBonus] = useState('0');
  const [salaryCut, setSalaryCut] = useState('0');
  const [salaryStatus, setSalaryStatus] = useState<'PAID' | 'PENDING'>('PAID');
  const [turfName, setTurfName] = useState('');
  const [turfPrice, setTurfPrice] = useState('');
  const [turfOpen, setTurfOpen] = useState('16:00');
  const [turfClose, setTurfClose] = useState('23:00');
  const [turfDuration, setTurfDuration] = useState('60');
  const [turfImages, setTurfImages] = useState<string[]>([]);
  const [imageUrl, setImageUrl] = useState('');
  const [rejectTarget, setRejectTarget] = useState<{ id: string; name: string } | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejecting, setRejecting] = useState(false);

  useEffect(() => {
    if (!isFetchingMe && !isAuthenticated) router.replace('/login?redirect=/owner');
  }, [isAuthenticated, isFetchingMe, router]);

  const mine = useQuery({
    queryKey: ['owner-mine'],
    queryFn: () => ownerService.mine(),
    enabled: isAuthenticated,
  });

  const turfs = useMemo(() => {
    const owned = mine.data?.owned ?? [];
    const assigned = (mine.data?.staff ?? []).map((row) => row.turf);
    const map = new Map<string, OwnedTurf>();
    [...owned, ...assigned].forEach((turf) => map.set(turf.id, turf));
    return [...map.values()];
  }, [mine.data]);

  const turfId = turfChoice || turfs[0]?.id || '';
  const isOwnerHere =
    user?.role === 'ADMIN' || (mine.data?.owned ?? []).some((turf) => turf.id === turfId);
  const granted = new Set(
    (mine.data?.staff ?? []).find((row) => row.turf.id === turfId)?.permissions ?? []
  );
  const can = (permission: string) => isOwnerHere || granted.has(permission);
  const tabs = (
    [
      ['board', 'Bookings', can('VIEW_BOOKINGS')],
      ['walkin', 'Walk-in & slots', can('CREATE_BOOKING') || can('EDIT_TURF')],
      ['payments', 'bKash / Nagad', can('EDIT_TURF')],
      ['people', 'Staff', isOwnerHere],
      ['turf', 'Turf', can('EDIT_TURF')],
      ['report', 'Report', can('VIEW_BOOKINGS')],
    ] as const
  ).filter((entry) => entry[2]);
  const visibleTab = tabs.some(([key]) => key === tab) ? tab : (tabs[0]?.[0] ?? 'board');

  const bookings = useQuery({
    queryKey: ['owner-bookings'],
    queryFn: () => ownerService.bookings(1),
    enabled: isAuthenticated && visibleTab === 'board',
  });

  const slots = useQuery({
    queryKey: ['owner-slots', turfId, date],
    queryFn: () => turfService.getTurfSlots(turfId, date),
    enabled: Boolean(turfId) && visibleTab === 'walkin',
  });

  const methods = useQuery({
    queryKey: ['owner-methods', turfId],
    queryFn: () => ownerService.paymentMethods(turfId),
    enabled: Boolean(turfId) && visibleTab === 'payments',
  });

  const staff = useQuery({
    queryKey: ['owner-staff', turfId],
    queryFn: () => ownerService.staff(turfId),
    enabled: Boolean(turfId) && visibleTab === 'people',
  });

  const employees = useQuery({
    queryKey: ['owner-employees', turfId],
    queryFn: () => ownerService.employees(turfId),
    enabled: Boolean(turfId) && visibleTab === 'people',
  });

  const salaries = useQuery({
    queryKey: ['owner-salaries', turfId],
    queryFn: () => ownerService.salaries(turfId),
    enabled: Boolean(turfId) && visibleTab === 'people',
  });

  const leaves = useQuery({
    queryKey: ['owner-leaves', turfId],
    queryFn: () => ownerService.leaves(turfId),
    enabled: Boolean(turfId) && visibleTab === 'people',
  });

  const salarySummary = useQuery({
    queryKey: ['owner-salary-summary', turfId],
    queryFn: () => ownerService.salarySummary(turfId),
    enabled: Boolean(turfId) && visibleTab === 'people',
  });

  const leaveSummary = useQuery({
    queryKey: ['owner-leave-summary', turfId],
    queryFn: () => ownerService.leaveSummary(turfId),
    enabled: Boolean(turfId) && visibleTab === 'people',
  });

  const employeeDetail = useQuery({
    queryKey: ['owner-employee', turfId, detailEmployeeId],
    queryFn: () => ownerService.employee(turfId, detailEmployeeId),
    enabled: Boolean(turfId) && Boolean(detailEmployeeId) && visibleTab === 'people',
  });

  const salaryDetail = useQuery({
    queryKey: ['owner-salary', turfId, detailSalaryId],
    queryFn: () => ownerService.salary(turfId, detailSalaryId),
    enabled: Boolean(turfId) && Boolean(detailSalaryId) && visibleTab === 'people',
  });

  const leaveDetail = useQuery({
    queryKey: ['owner-leave', turfId, detailLeaveId],
    queryFn: () => ownerService.leave(turfId, detailLeaveId),
    enabled: Boolean(turfId) && Boolean(detailLeaveId) && visibleTab === 'people',
  });

  const report = useQuery({
    queryKey: ['owner-report', turfId],
    queryFn: () => ownerService.report(turfId),
    enabled: Boolean(turfId) && visibleTab === 'report',
  });

  const turfDetail = useQuery({
    queryKey: ['owner-turf', turfId],
    queryFn: () => turfService.getTurfById(turfId),
    enabled: Boolean(turfId) && visibleTab === 'turf',
  });

  const [loadedTurfId, setLoadedTurfId] = useState('');
  const loadedTurf = turfDetail.data;
  if (loadedTurf && loadedTurf.id !== loadedTurfId) {
    setLoadedTurfId(loadedTurf.id);
    setTurfName(loadedTurf.name);
    setTurfPrice(String(loadedTurf.pricePerHour));
    setTurfOpen(loadedTurf.openTime.slice(0, 5));
    setTurfClose(loadedTurf.closeTime.slice(0, 5));
    setTurfDuration(String(loadedTurf.slotDurationMinutes || 60));
    setTurfImages(loadedTurf.images ?? []);
  }

  const refreshBoard = () => {
    queryClient.invalidateQueries({ queryKey: ['owner-bookings'] });
    queryClient.invalidateQueries({ queryKey: ['owner-slots'] });
  };

  const run = (work: () => Promise<unknown>, ok: string) =>
    work()
      .then(() => {
        toast.success(ok);
        refreshBoard();
      })
      .catch((error) => toast.error(getErrorMessage(error)));

  const walkIn = useMutation({
    mutationFn: () =>
      ownerService.walkIn({
        turfId,
        slotId,
        date,
        customerName: walkName.trim(),
        customerPhone: walkPhone.trim(),
      }),
    onSuccess: () => {
      toast.success('Walk-in booked');
      setWalkName('');
      setWalkPhone('');
      setSlotId('');
      refreshBoard();
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const saveMethod = useMutation({
    mutationFn: () => {
      const body = {
        provider,
        accountNumber: accountNumber.trim(),
        instruction: instruction.trim() || undefined,
        qrCodeUrl: qrCodeUrl.trim() || undefined,
      };
      return editingMethodId
        ? ownerService.updatePaymentMethod(turfId, editingMethodId, body)
        : ownerService.addPaymentMethod(turfId, body);
    },
    onSuccess: () => {
      toast.success(editingMethodId ? 'Payment number updated' : 'Payment number saved');
      setEditingMethodId(null);
      setAccountNumber('');
      setInstruction('');
      setQrCodeUrl('');
      queryClient.invalidateQueries({ queryKey: ['owner-methods', turfId] });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const addStaff = useMutation({
    mutationFn: () => ownerService.addStaff(turfId, staffPhone.trim(), staffPerms),
    onSuccess: () => {
      toast.success('Staff added');
      setStaffPhone('');
      queryClient.invalidateQueries({ queryKey: ['owner-staff', turfId] });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const addSlot = useMutation({
    mutationFn: () =>
      ownerService.customSlot(turfId, {
        date,
        startTime: customStart.slice(0, 5),
        endTime: customEnd.slice(0, 5),
        customPrice: customPrice ? Number(customPrice) : undefined,
      }),
    onSuccess: () => {
      toast.success('Custom slot added');
      setCustomPrice('');
      queryClient.invalidateQueries({ queryKey: ['owner-slots', turfId, date] });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const paySalary = useMutation({
    mutationFn: () => {
      const now = new Date();
      return ownerService.paySalary(turfId, salaryEmployeeId, {
        month: now.getMonth() + 1,
        year: now.getFullYear(),
        bonus: Number(salaryBonus || 0),
        deductions: Number(salaryCut || 0),
        status: salaryStatus,
      });
    },
    onSuccess: () => {
      toast.success('Salary recorded');
      queryClient.invalidateQueries({ queryKey: ['owner-salaries', turfId] });
      queryClient.invalidateQueries({ queryKey: ['owner-salary-summary', turfId] });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const recordLeave = useMutation({
    mutationFn: () =>
      ownerService.recordLeave(turfId, leaveEmployeeId, {
        startDate: leaveStart,
        endDate: leaveEnd,
        leaveType,
        status: 'PENDING',
      }),
    onSuccess: () => {
      toast.success('Leave recorded');
      queryClient.invalidateQueries({ queryKey: ['owner-leaves', turfId] });
      queryClient.invalidateQueries({ queryKey: ['owner-leave-summary', turfId] });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const saveEmployee = useMutation({
    mutationFn: () => {
      const body = {
        name: employeeName.trim(),
        phone: employeePhone.trim() || undefined,
        designation: employeeRole.trim(),
        baseSalary: Number(employeePay),
      };
      return editingEmployeeId
        ? ownerService.updateEmployee(turfId, editingEmployeeId, body)
        : ownerService.addEmployee(turfId, { ...body, joiningDate: localDate() });
    },
    onSuccess: () => {
      toast.success(editingEmployeeId ? 'Employee updated' : 'Employee added');
      setEditingEmployeeId(null);
      setEmployeeName('');
      setEmployeePhone('');
      queryClient.invalidateQueries({ queryKey: ['owner-employees', turfId] });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const uploadPhoto = useMutation({
    mutationFn: (file: File) => adminService.uploadTurfImage(turfId, file),
    onSuccess: (result) => {
      setTurfImages((current) =>
        current.includes(result.imageUrl) ? current : [...current, result.imageUrl]
      );
      toast.success('Photo uploaded');
      queryClient.invalidateQueries({ queryKey: ['owner-turf', turfId] });
      queryClient.invalidateQueries({ queryKey: ['public-turfs'] });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const removePhoto = useMutation({
    mutationFn: async (url: string) => {
      try {
        await adminService.deleteTurfImage(turfId, url);
      } catch (error) {
        if (!getErrorMessage(error).toLowerCase().includes('not found')) throw error;
      }
      return url;
    },
    onSuccess: (url) => {
      setTurfImages((current) => current.filter((item) => item !== url));
      toast.success('Photo removed');
      queryClient.invalidateQueries({ queryKey: ['owner-turf', turfId] });
      queryClient.invalidateQueries({ queryKey: ['public-turfs'] });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const saveTurf = useMutation({
    mutationFn: () =>
      turfService.updateTurf(turfId, {
        name: turfName.trim(),
        pricePerHour: Number(turfPrice),
        openTime: turfOpen.slice(0, 5),
        closeTime: turfClose.slice(0, 5),
        slotDurationMinutes: Number(turfDuration) as 30 | 60 | 90,
        images: turfImages,
      }),
    onSuccess: () => {
      toast.success('Turf updated');
      queryClient.invalidateQueries({ queryKey: ['owner-turf', turfId] });
      queryClient.invalidateQueries({ queryKey: ['owner-mine'] });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const generateSlots = useMutation({
    mutationFn: () => ownerService.generateSlots(turfId, Number(generateDays)),
    onSuccess: () => {
      toast.success('Slots generated');
      queryClient.invalidateQueries({ queryKey: ['owner-slots', turfId, date] });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  if (!isAuthenticated) return null;

  const turfBookings = (bookings.data?.data ?? []).filter(
    (row) => !turfId || row.turf?.id === turfId
  );
  const metrics = (report.data as { metrics?: Record<string, number> } | undefined)?.metrics;

  return (
    <main className="min-h-screen bg-[#050811] px-4 py-24 text-white">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-400">
              {user?.role === 'ADMIN' ? 'Admin' : isOwnerHere ? 'Owner' : 'Staff'}
            </p>
            <h1 className="text-2xl font-black">Today&apos;s board</h1>
          </div>
          <DarkSelect
            className="w-full max-w-xs"
            value={turfId}
            onChange={setTurfId}
            options={turfs.map((turf) => ({ value: turf.id, label: turf.name }))}
            placeholder="Select turf"
          />
        </div>

        {mine.isSuccess && turfs.length === 0 && (
          <p className="rounded-2xl border border-slate-800 p-6 text-sm text-slate-400">
            This account does not own a turf yet. Create one from the admin turf page, or register
            as an owner.
          </p>
        )}

        <div className="flex gap-2 overflow-x-auto pb-1">
          {tabs.map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-black uppercase tracking-wide ${
                visibleTab === key
                  ? 'bg-emerald-500 text-slate-950'
                  : 'border border-white/10 bg-white/5 text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {visibleTab === 'board' && can('VIEW_BOOKINGS') && (
          <section className="overflow-hidden rounded-3xl border border-white/10 bg-[#0b1220]">
            <div className="flex items-end justify-between gap-3 border-b border-white/5 px-5 py-4">
              <div>
                <h2 className="text-sm font-black">Bookings</h2>
                <p className="text-xs text-slate-500">
                  {turfBookings.filter((booking) => booking.status !== 'CANCELLED').length} open ·{' '}
                  {turfBookings.filter((booking) => booking.status === 'CANCELLED').length}{' '}
                  cancelled
                </p>
              </div>
            </div>
            {bookings.isLoading && (
              <p className="px-5 py-6 text-sm text-slate-500">Loading bookings...</p>
            )}
            <div className="divide-y divide-white/5">
              {[...turfBookings]
                .sort((a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status])
                .map((booking) => {
                  const cancelled = booking.status === 'CANCELLED';
                  const phone = booking.customerPhone || booking.user?.phone || 'No phone';
                  return (
                    <article
                      key={booking.id}
                      className={`flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center ${
                        cancelled ? 'bg-black/20' : ''
                      }`}
                    >
                      <div className="w-full shrink-0 sm:w-28">
                        <p
                          className={`text-lg font-black tracking-tight ${
                            cancelled ? 'text-slate-500' : 'text-white'
                          }`}
                        >
                          {booking.slot ? formatSlotTime(booking.slot.startTime) : '—'}
                        </p>
                        <p className="text-[11px] font-semibold text-slate-500">
                          {booking.slot
                            ? `${formatSlotTime(booking.slot.endTime)} · ${bookingDay(booking.slot.date)}`
                            : 'No slot'}
                        </p>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className={`font-black ${cancelled ? 'text-slate-400' : ''}`}>
                            {customerLabel(booking)}
                          </p>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-black uppercase tracking-wide ${STATUS_TONE[booking.status]}`}
                          >
                            {booking.status}
                          </span>
                          <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                            {CHANNEL_LABEL[booking.channel]}
                          </span>
                          {!cancelled && (
                            <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                              {PAYMENT_LABEL[booking.paymentStatus] || booking.paymentStatus}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-slate-400">{phone}</p>
                        {booking.transactionId && (
                          <p className="mt-1 truncate text-xs text-amber-200/80">
                            {booking.paymentProvider} {booking.senderNumber} ·{' '}
                            {booking.transactionId}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                        <p
                          className={`text-lg font-black ${
                            cancelled ? 'text-slate-500' : 'text-emerald-300'
                          }`}
                        >
                          ৳{Number(booking.totalAmount)}
                        </p>
                        <div className="flex flex-wrap justify-end gap-2">
                          {can('UPDATE_BOOKING') &&
                            booking.channel === 'REQUEST' &&
                            booking.status === 'PENDING' && (
                              <button
                                className="rounded-lg bg-emerald-500 px-3 py-2 text-xs font-black text-slate-950"
                                onClick={() =>
                                  run(() => ownerService.confirm(booking.id), 'Request confirmed')
                                }
                              >
                                Confirm
                              </button>
                            )}
                          {can('UPDATE_BOOKING') &&
                            booking.status !== 'CANCELLED' &&
                            booking.paymentStatus !== 'PAID' && (
                              <button
                                className="rounded-lg bg-white/10 px-3 py-2 text-xs font-black"
                                onClick={() =>
                                  run(
                                    () => ownerService.verifyPayment(booking.id),
                                    'Payment marked received'
                                  )
                                }
                              >
                                Mark paid
                              </button>
                            )}
                          {can('UPDATE_BOOKING') && booking.status === 'PENDING' && (
                            <button
                              className="rounded-lg bg-rose-500/15 px-3 py-2 text-xs font-black text-rose-200"
                              onClick={() => {
                                setRejectReason('');
                                setRejectTarget({
                                  id: booking.id,
                                  name: customerLabel(booking),
                                });
                              }}
                            >
                              Reject
                            </button>
                          )}
                          {can('CANCEL_BOOKING') &&
                            (booking.status === 'PENDING' || booking.status === 'CONFIRMED') && (
                              <button
                                className="rounded-lg px-3 py-2 text-xs font-black text-slate-400"
                                onClick={() =>
                                  run(() => ownerService.cancel(booking.id), 'Booking cancelled')
                                }
                              >
                                Cancel
                              </button>
                            )}
                        </div>
                      </div>
                    </article>
                  );
                })}
            </div>
            {!bookings.isLoading && turfBookings.length === 0 && (
              <p className="px-5 py-8 text-sm text-slate-500">No bookings on this turf yet.</p>
            )}
          </section>
        )}

        {visibleTab === 'walkin' && (can('CREATE_BOOKING') || can('EDIT_TURF')) && (
          <section className="grid gap-4 lg:grid-cols-[320px_1fr]">
            {can('CREATE_BOOKING') && (
              <form
                className={panel}
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!slotId) return toast.error('Pick a free slot');
                  walkIn.mutate();
                }}
              >
                <h2 className="font-black">Walk-in</h2>
                <DateField label="Date" value={date} onChange={setDate} />
                <input
                  className={field}
                  placeholder="Customer name"
                  value={walkName}
                  onChange={(e) => setWalkName(e.target.value)}
                  required
                />
                <input
                  className={field}
                  placeholder="01XXXXXXXXX"
                  value={walkPhone}
                  onChange={(e) => setWalkPhone(e.target.value)}
                  required
                />
                <button
                  className="h-11 rounded-xl bg-emerald-500 px-4 text-xs font-black uppercase text-slate-950"
                  disabled={walkIn.isPending}
                >
                  Book walk-in
                </button>
              </form>
            )}
            <div className={panel}>
              <h2 className="font-black">Slots · {bookingDay(date)}</h2>
              <div className="divide-y divide-white/5">
                {(slots.data?.slots ?? []).map((slot) => {
                  const taken = slot.isBooked || slot.isBlocked;
                  return (
                    <div key={slot.id} className="flex items-center justify-between gap-3 py-3">
                      <button
                        type="button"
                        disabled={taken || !can('CREATE_BOOKING')}
                        onClick={() => setSlotId(slot.id)}
                        className={`text-left text-sm font-black ${
                          slotId === slot.id ? 'text-emerald-300' : 'text-white'
                        } disabled:text-slate-600`}
                      >
                        {formatSlotTime(slot.startTime)} – {formatSlotTime(slot.endTime)}
                        {slot.isBooked ? ' · booked' : slot.isBlocked ? ' · blocked' : ''}
                      </button>
                      {can('EDIT_TURF') && !slot.isBooked && (
                        <div className="flex gap-2">
                          <button
                            className="rounded-lg bg-white/5 px-3 py-1.5 text-[11px] font-black text-slate-300"
                            onClick={() =>
                              run(
                                () =>
                                  ownerService.blockSlot(
                                    turfId,
                                    slot.id,
                                    !slot.isBlocked,
                                    slot.isBlocked ? undefined : 'Blocked by owner'
                                  ),
                                slot.isBlocked ? 'Slot opened' : 'Slot blocked'
                              )
                            }
                          >
                            {slot.isBlocked ? 'Unblock' : 'Block'}
                          </button>
                          <button
                            className="rounded-lg bg-rose-500/10 px-3 py-1.5 text-[11px] font-black text-rose-200"
                            onClick={() =>
                              run(
                                () => ownerService.deleteSlot(turfId, slot.id),
                                'Slot deleted'
                              ).then(() =>
                                queryClient.invalidateQueries({
                                  queryKey: ['owner-slots', turfId, date],
                                })
                              )
                            }
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
                {!slots.isLoading && (slots.data?.slots ?? []).length === 0 && (
                  <p className="py-4 text-sm text-slate-500">No slots on this date.</p>
                )}
              </div>
            </div>
            {can('EDIT_TURF') && (
              <>
                <form
                  className={panel}
                  onSubmit={(event) => {
                    event.preventDefault();
                    addSlot.mutate();
                  }}
                >
                  <h2 className="font-black">Custom slot</h2>
                  <p className="text-xs text-slate-500">
                    Uses {bookingDay(date)}. Times stay in 24-hour format.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      className={field}
                      type="time"
                      value={customStart}
                      onChange={(e) => setCustomStart(e.target.value)}
                      required
                    />
                    <input
                      className={field}
                      type="time"
                      value={customEnd}
                      onChange={(e) => setCustomEnd(e.target.value)}
                      required
                    />
                  </div>
                  <input
                    className={field}
                    type="number"
                    min={0}
                    placeholder="Price, blank uses turf price"
                    value={customPrice}
                    onChange={(e) => setCustomPrice(e.target.value)}
                  />
                  <button
                    className="h-11 rounded-xl bg-white/10 px-4 text-xs font-black uppercase"
                    disabled={addSlot.isPending}
                  >
                    Add slot
                  </button>
                </form>
                <form
                  className={panel}
                  onSubmit={(event) => {
                    event.preventDefault();
                    const days = Number(generateDays);
                    if (!Number.isInteger(days) || days < 1 || days > 30) {
                      toast.error('Choose between 1 and 30 days');
                      return;
                    }
                    generateSlots.mutate();
                  }}
                >
                  <h2 className="font-black">Generate upcoming slots</h2>
                  <p className="text-xs text-slate-500">
                    Fills opening hours for the next few days. Existing slots stay as they are.
                  </p>
                  <input
                    className="h-11 w-28 rounded-xl border border-white/10 bg-black/30 px-3 text-sm text-white outline-none scheme-dark"
                    type="number"
                    min={1}
                    max={30}
                    value={generateDays}
                    onChange={(e) => setGenerateDays(e.target.value)}
                  />
                  <button
                    className="h-11 rounded-xl bg-white/10 px-4 text-xs font-black uppercase"
                    disabled={generateSlots.isPending}
                  >
                    Generate
                  </button>
                </form>
              </>
            )}
          </section>
        )}

        {visibleTab === 'payments' && can('EDIT_TURF') && (
          <section className="grid gap-4 md:grid-cols-2">
            <form
              className={panel}
              onSubmit={(event) => {
                event.preventDefault();
                saveMethod.mutate();
              }}
            >
              <h2 className="font-black">{editingMethodId ? 'Update number' : 'Payment number'}</h2>
              <DarkSelect
                value={provider}
                onChange={setProvider}
                options={['BKASH', 'NAGAD', 'ROCKET', 'UPAY', 'BANK', 'CASH'].map((item) => ({
                  value: item,
                  label: item,
                }))}
              />
              <input
                className={field}
                placeholder="Account number"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                required
              />
              <input
                className={field}
                placeholder="Send money and share the TrxID"
                value={instruction}
                onChange={(e) => setInstruction(e.target.value)}
              />
              <input
                className={field}
                placeholder="QR image link"
                value={qrCodeUrl}
                onChange={(e) => setQrCodeUrl(e.target.value)}
              />
              <div className="flex gap-2">
                <button
                  className="h-10 rounded-lg bg-emerald-500 px-4 text-xs font-black uppercase text-slate-950"
                  disabled={saveMethod.isPending}
                >
                  {editingMethodId ? 'Update' : 'Save'}
                </button>
                {editingMethodId && (
                  <button
                    type="button"
                    className="h-10 rounded-lg px-4 text-xs font-black text-slate-400"
                    onClick={() => {
                      setEditingMethodId(null);
                      setAccountNumber('');
                      setInstruction('');
                      setQrCodeUrl('');
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
            <div className="space-y-2">
              {(Array.isArray(methods.data) ? methods.data : []).map((method) => (
                <div key={method.id} className="rounded-2xl border border-white/10 bg-black/20 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-black">
                        {method.provider}{' '}
                        <span className={method.isActive ? 'text-emerald-400' : 'text-slate-500'}>
                          {method.isActive ? 'On' : 'Off'}
                        </span>
                      </p>
                      <p className="text-sm text-emerald-300">{method.accountNumber}</p>
                      {method.instruction && (
                        <p className="text-xs text-slate-400">{method.instruction}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap justify-end gap-2">
                      <button
                        className="text-xs font-black text-slate-300"
                        onClick={() => {
                          setEditingMethodId(method.id);
                          setProvider(method.provider);
                          setAccountNumber(method.accountNumber);
                          setInstruction(method.instruction || '');
                          setQrCodeUrl(method.qrCodeUrl || '');
                        }}
                      >
                        Edit
                      </button>
                      <button
                        className="text-xs font-black text-amber-300"
                        onClick={() =>
                          run(
                            () =>
                              ownerService.updatePaymentMethod(turfId, method.id, {
                                isActive: !method.isActive,
                              }),
                            method.isActive ? 'Number turned off' : 'Number turned on'
                          ).then(() =>
                            queryClient.invalidateQueries({ queryKey: ['owner-methods', turfId] })
                          )
                        }
                      >
                        {method.isActive ? 'Turn off' : 'Turn on'}
                      </button>
                      <button
                        className="text-xs font-black text-rose-300"
                        onClick={() =>
                          run(
                            () => ownerService.deletePaymentMethod(turfId, method.id),
                            'Number deleted'
                          ).then(() =>
                            queryClient.invalidateQueries({ queryKey: ['owner-methods', turfId] })
                          )
                        }
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  {method.qrCodeUrl && (
                    // External QR links are not in the image allow-list.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={method.qrCodeUrl}
                      alt={`${method.provider} QR`}
                      className="mt-2 h-24 w-24 rounded-lg bg-white object-contain"
                    />
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {visibleTab === 'people' && isOwnerHere && (
          <section className="grid gap-6 md:grid-cols-2">
            <div className="space-y-3">
              <form
                className={panel}
                onSubmit={(event) => {
                  event.preventDefault();
                  addStaff.mutate();
                }}
              >
                <h2 className="font-black">Staff account</h2>
                <p className="text-xs text-slate-500">
                  They must already have a TurfBook account with this phone.
                </p>
                <input
                  className={field}
                  placeholder="01XXXXXXXXX"
                  value={staffPhone}
                  onChange={(e) => setStaffPhone(e.target.value)}
                  required
                />
                <div className="grid gap-2">
                  {PERMISSIONS.map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2 text-xs text-slate-300">
                      <Checkbox
                        checked={staffPerms.includes(key)}
                        onCheckedChange={() =>
                          setStaffPerms((current) =>
                            current.includes(key)
                              ? current.filter((item) => item !== key)
                              : [...current, key]
                          )
                        }
                      />
                      {label}
                    </label>
                  ))}
                </div>
                <button
                  className="h-10 rounded-lg bg-emerald-500 px-4 text-xs font-black uppercase text-slate-950"
                  disabled={staffPerms.length === 0}
                >
                  Add staff
                </button>
              </form>
              {(Array.isArray(staff.data) ? staff.data : []).map((member) => (
                <div
                  key={member.id}
                  className="space-y-2 rounded-xl border border-slate-800 px-3 py-2"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold">{member.user.name}</p>
                      <p className="text-xs text-slate-400">{member.user.phone}</p>
                    </div>
                    <button
                      className="text-xs font-black text-rose-300"
                      onClick={() =>
                        run(
                          () => ownerService.removeStaff(turfId, member.user.id),
                          'Staff removed'
                        ).then(() =>
                          queryClient.invalidateQueries({ queryKey: ['owner-staff', turfId] })
                        )
                      }
                    >
                      Remove
                    </button>
                  </div>
                  <div className="grid gap-1">
                    {PERMISSIONS.map(([key, label]) => (
                      <label key={key} className="flex items-center gap-2 text-xs text-slate-400">
                        <Checkbox
                          checked={member.permissions.includes(key)}
                          onCheckedChange={() => {
                            const next = member.permissions.includes(key)
                              ? member.permissions.filter((item) => item !== key)
                              : [...member.permissions, key];
                            if (next.length === 0) {
                              toast.error('Keep at least one permission');
                              return;
                            }
                            run(
                              () => ownerService.updateStaff(turfId, member.user.id, next),
                              'Permissions updated'
                            ).then(() =>
                              queryClient.invalidateQueries({ queryKey: ['owner-staff', turfId] })
                            );
                          }}
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <form
              className={panel}
              onSubmit={(event) => {
                event.preventDefault();
                saveEmployee.mutate();
              }}
            >
              <h2 className="font-black">{editingEmployeeId ? 'Update employee' : 'Employee'}</h2>
              <input
                className={field}
                placeholder="Name"
                value={employeeName}
                onChange={(e) => setEmployeeName(e.target.value)}
                required
              />
              <input
                className={field}
                placeholder="01XXXXXXXXX"
                value={employeePhone}
                onChange={(e) => setEmployeePhone(e.target.value)}
              />
              <input
                className={field}
                placeholder="Designation"
                value={employeeRole}
                onChange={(e) => setEmployeeRole(e.target.value)}
                required
              />
              <input
                className={field}
                type="number"
                min={0}
                value={employeePay}
                onChange={(e) => setEmployeePay(e.target.value)}
                required
              />
              <div className="flex gap-2">
                <button
                  className="h-10 rounded-lg bg-emerald-500 px-4 text-xs font-black uppercase text-slate-950"
                  disabled={saveEmployee.isPending}
                >
                  {editingEmployeeId ? 'Save changes' : 'Add employee'}
                </button>
                {editingEmployeeId && (
                  <button
                    type="button"
                    className="h-10 px-4 text-xs font-black text-slate-400"
                    onClick={() => {
                      setEditingEmployeeId(null);
                      setEmployeeName('');
                      setEmployeePhone('');
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
              <div className="space-y-2 pt-2">
                {(employees.data?.data ?? []).map((employee) => (
                  <div
                    key={employee.id}
                    className="flex items-center justify-between gap-2 text-sm text-slate-300"
                  >
                    <p>
                      {employee.name} · {employee.designation} · ৳{Number(employee.baseSalary)}
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className="text-xs font-black text-slate-300"
                        onClick={() => {
                          setEditingEmployeeId(employee.id);
                          setEmployeeName(employee.name);
                          setEmployeePhone(employee.phone || '');
                          setEmployeeRole(employee.designation);
                          setEmployeePay(String(Number(employee.baseSalary)));
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="text-xs font-black text-slate-300"
                        onClick={() => setDetailEmployeeId(employee.id)}
                      >
                        History
                      </button>
                      <button
                        type="button"
                        className="text-xs font-black text-rose-300"
                        onClick={() =>
                          run(
                            () => ownerService.deleteEmployee(turfId, employee.id),
                            'Employee removed'
                          ).then(() =>
                            queryClient.invalidateQueries({ queryKey: ['owner-employees', turfId] })
                          )
                        }
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              {employeeDetail.data && (
                <div className="rounded-xl border border-slate-800 p-3 text-sm text-slate-300">
                  <p className="font-black text-white">{employeeDetail.data.name}</p>
                  <p>
                    {employeeDetail.data.phone || 'No phone'} ·{' '}
                    {employeeDetail.data.email || 'No email'}
                  </p>
                  <p>
                    Paid ৳{Number(employeeDetail.data.stats?.totalSalaryPaid || 0)} · Leave days{' '}
                    {Number(employeeDetail.data.stats?.totalLeavesTaken || 0)}
                  </p>
                  {employeeDetail.data.notes && <p>{employeeDetail.data.notes}</p>}
                </div>
              )}
            </form>
            <form
              className={`${panel} md:col-span-2`}
              onSubmit={(event) => {
                event.preventDefault();
                if (!salaryEmployeeId) return toast.error('Pick an employee');
                paySalary.mutate();
              }}
            >
              <h2 className="font-black">Salary this month</h2>
              {salarySummary.data && (
                <p className="text-xs text-slate-400">
                  Paid ৳{Number(salarySummary.data.paid.totalNetAmount || 0)} · Still due ৳
                  {Number(salarySummary.data.pending.totalNetAmount || 0)}
                </p>
              )}
              <DarkSelect
                value={salaryEmployeeId}
                onChange={setSalaryEmployeeId}
                placeholder="Select employee"
                options={(employees.data?.data ?? []).map((employee) => ({
                  value: employee.id,
                  label: employee.name,
                }))}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                    Bonus
                  </span>
                  <input
                    className={field}
                    type="number"
                    min={0}
                    value={salaryBonus}
                    onChange={(e) => setSalaryBonus(e.target.value)}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                    Deduction
                  </span>
                  <input
                    className={field}
                    type="number"
                    min={0}
                    value={salaryCut}
                    onChange={(e) => setSalaryCut(e.target.value)}
                  />
                </label>
              </div>
              <RadioGroup
                value={salaryStatus}
                onValueChange={(value) => setSalaryStatus(value as 'PAID' | 'PENDING')}
                className="grid grid-cols-2 gap-2"
              >
                <label className="flex h-11 items-center gap-2 rounded-xl border border-white/10 px-3 text-sm text-slate-200">
                  <RadioGroupItem value="PAID" />
                  Paid cash
                </label>
                <label className="flex h-11 items-center gap-2 rounded-xl border border-white/10 px-3 text-sm text-slate-200">
                  <RadioGroupItem value="PENDING" />
                  Still due
                </label>
              </RadioGroup>
              <button
                className="h-10 rounded-lg bg-emerald-500 px-4 text-xs font-black uppercase text-slate-950"
                disabled={paySalary.isPending}
              >
                Record salary
              </button>
              <div className="space-y-2">
                {(salaries.data?.data ?? []).map((row) => (
                  <div
                    key={row.id}
                    className="flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-3 text-sm text-slate-300"
                  >
                    <p>
                      {row.employee?.name} · {row.month}/{row.year} · ৳{Number(row.netAmount)} ·{' '}
                      {row.status}
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className="text-xs font-black text-sky-300"
                        onClick={() => setDetailSalaryId(row.id)}
                      >
                        Detail
                      </button>
                      {row.status === 'PENDING' && (
                        <button
                          type="button"
                          className="text-xs font-black text-emerald-300"
                          onClick={() =>
                            run(
                              () => ownerService.updateSalary(turfId, row.id, { status: 'PAID' }),
                              'Salary marked paid'
                            ).then(() => {
                              queryClient.invalidateQueries({
                                queryKey: ['owner-salaries', turfId],
                              });
                              queryClient.invalidateQueries({
                                queryKey: ['owner-salary-summary', turfId],
                              });
                            })
                          }
                        >
                          Mark paid
                        </button>
                      )}
                      <button
                        type="button"
                        className="text-xs font-black text-rose-300"
                        onClick={() =>
                          run(
                            () => ownerService.deleteSalary(turfId, row.id),
                            'Salary deleted'
                          ).then(() => {
                            queryClient.invalidateQueries({ queryKey: ['owner-salaries', turfId] });
                            queryClient.invalidateQueries({
                              queryKey: ['owner-salary-summary', turfId],
                            });
                          })
                        }
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              {salaryDetail.data && (
                <div className="rounded-xl border border-slate-800 p-3 text-sm text-slate-300">
                  <p className="font-black text-white">
                    {salaryDetail.data.employee?.name} · {salaryDetail.data.month}/
                    {salaryDetail.data.year}
                  </p>
                  <p>
                    {salaryDetail.data.employee?.designation || 'Staff'} ·{' '}
                    {salaryDetail.data.employee?.phone || 'No phone'}
                  </p>
                  <p>
                    Base ৳{Number(salaryDetail.data.baseAmount)} · Bonus ৳
                    {Number(salaryDetail.data.bonus)} · Cut ৳{Number(salaryDetail.data.deductions)}{' '}
                    · Net ৳{Number(salaryDetail.data.netAmount)}
                  </p>
                  <p>
                    {salaryDetail.data.status}
                    {salaryDetail.data.paymentMethod ? ` · ${salaryDetail.data.paymentMethod}` : ''}
                    {salaryDetail.data.paidBy
                      ? ` · recorded by ${salaryDetail.data.paidBy.name}`
                      : ''}
                  </p>
                  {salaryDetail.data.notes && <p>{salaryDetail.data.notes}</p>}
                </div>
              )}
            </form>
            <form
              className={`${panel} md:col-span-2`}
              onSubmit={(event) => {
                event.preventDefault();
                if (!leaveEmployeeId) return toast.error('Pick an employee');
                recordLeave.mutate();
              }}
            >
              <h2 className="font-black">Leave</h2>
              {leaveSummary.data && (
                <p className="text-xs text-slate-400">
                  Approved {leaveSummary.data.totalApprovedLeavesCount} records ·{' '}
                  {leaveSummary.data.totalApprovedDaysCount} days
                </p>
              )}
              <DarkSelect
                value={leaveEmployeeId}
                onChange={setLeaveEmployeeId}
                placeholder="Select employee"
                options={(employees.data?.data ?? []).map((employee) => ({
                  value: employee.id,
                  label: employee.name,
                }))}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <DateField label="From" value={leaveStart} onChange={setLeaveStart} />
                <DateField label="To" value={leaveEnd} onChange={setLeaveEnd} />
              </div>
              <DarkSelect
                value={leaveType}
                onChange={setLeaveType}
                options={['CASUAL', 'SICK', 'UNPAID', 'OTHER'].map((item) => ({
                  value: item,
                  label: item,
                }))}
              />
              <button
                className="h-10 rounded-lg bg-emerald-500 px-4 text-xs font-black uppercase text-slate-950"
                disabled={recordLeave.isPending}
              >
                Record leave
              </button>
              <div className="space-y-2">
                {(leaves.data?.data ?? []).map((row) => (
                  <div
                    key={row.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-300"
                  >
                    <p>
                      {row.employee?.name} · {row.leaveType} · {String(row.startDate).slice(0, 10)}{' '}
                      to {String(row.endDate).slice(0, 10)} · {row.status}
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className="text-xs font-black text-sky-300"
                        onClick={() => setDetailLeaveId(row.id)}
                      >
                        Detail
                      </button>
                      {row.status === 'PENDING' && (
                        <>
                          <button
                            type="button"
                            className="text-xs font-black text-emerald-300"
                            onClick={() =>
                              run(
                                () => ownerService.updateLeave(turfId, row.id, 'APPROVED'),
                                'Leave approved'
                              ).then(() => {
                                queryClient.invalidateQueries({
                                  queryKey: ['owner-leaves', turfId],
                                });
                                queryClient.invalidateQueries({
                                  queryKey: ['owner-leave-summary', turfId],
                                });
                              })
                            }
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className="text-xs font-black text-rose-300"
                            onClick={() =>
                              run(
                                () => ownerService.updateLeave(turfId, row.id, 'REJECTED'),
                                'Leave rejected'
                              ).then(() => {
                                queryClient.invalidateQueries({
                                  queryKey: ['owner-leaves', turfId],
                                });
                                queryClient.invalidateQueries({
                                  queryKey: ['owner-leave-summary', turfId],
                                });
                              })
                            }
                          >
                            Reject
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        className="text-xs font-black text-rose-300"
                        onClick={() =>
                          run(() => ownerService.deleteLeave(turfId, row.id), 'Leave deleted').then(
                            () => {
                              queryClient.invalidateQueries({ queryKey: ['owner-leaves', turfId] });
                              queryClient.invalidateQueries({
                                queryKey: ['owner-leave-summary', turfId],
                              });
                            }
                          )
                        }
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              {leaveDetail.data && (
                <div className="rounded-xl border border-slate-800 p-3 text-sm text-slate-300">
                  <p className="font-black text-white">
                    {leaveDetail.data.employee?.name} · {leaveDetail.data.leaveType}
                  </p>
                  <p>
                    {leaveDetail.data.employee?.designation || 'Staff'} ·{' '}
                    {leaveDetail.data.employee?.phone || 'No phone'}
                  </p>
                  <p>
                    {String(leaveDetail.data.startDate).slice(0, 10)} to{' '}
                    {String(leaveDetail.data.endDate).slice(0, 10)} · {leaveDetail.data.daysCount}{' '}
                    day{leaveDetail.data.daysCount === 1 ? '' : 's'} · {leaveDetail.data.status}
                  </p>
                  <p>
                    {leaveDetail.data.approvedBy
                      ? `Approved by ${leaveDetail.data.approvedBy.name}`
                      : 'No approver yet'}
                  </p>
                  {leaveDetail.data.reason && <p>{leaveDetail.data.reason}</p>}
                </div>
              )}
            </form>
          </section>
        )}

        {visibleTab === 'turf' && can('EDIT_TURF') && (
          <section className="grid gap-6 md:grid-cols-2">
            <form
              className={panel}
              onSubmit={(event) => {
                event.preventDefault();
                saveTurf.mutate();
              }}
            >
              <h2 className="font-black">Turf details</h2>
              <input
                className={field}
                value={turfName}
                onChange={(e) => setTurfName(e.target.value)}
                required
              />
              <input
                className={field}
                type="number"
                min={100}
                value={turfPrice}
                onChange={(e) => setTurfPrice(e.target.value)}
                required
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  className={field}
                  type="time"
                  value={turfOpen}
                  onChange={(e) => setTurfOpen(e.target.value)}
                  required
                />
                <input
                  className={field}
                  type="time"
                  value={turfClose}
                  onChange={(e) => setTurfClose(e.target.value)}
                  required
                />
              </div>
              <DarkSelect
                value={turfDuration}
                onChange={setTurfDuration}
                options={[
                  { value: '30', label: '30 minutes' },
                  { value: '60', label: '60 minutes' },
                  { value: '90', label: '90 minutes' },
                ]}
              />
              <button
                className="h-10 rounded-lg bg-emerald-500 px-4 text-xs font-black uppercase text-slate-950"
                disabled={saveTurf.isPending}
              >
                Save turf
              </button>
            </form>
            <div className={panel}>
              <h2 className="font-black">Photos</h2>
              <p className="text-xs text-slate-500">
                JPEG, PNG, or WEBP. Up to 5MB. The file is saved as soon as you choose it.
              </p>
              <label className="flex h-10 cursor-pointer items-center justify-center rounded-lg bg-emerald-500 px-3 text-xs font-black uppercase text-slate-950">
                {uploadPhoto.isPending ? 'Uploading' : 'Upload photo'}
                <input
                  className="sr-only"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={!turfId || uploadPhoto.isPending}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = '';
                    if (!file) return;
                    uploadPhoto.mutate(file);
                  }}
                />
              </label>
              <form
                className="flex gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  const next = imageUrl.trim();
                  if (!next.startsWith('https://') || next.includes('\\')) {
                    toast.error('Use an https image link');
                    return;
                  }
                  setTurfImages((current) => [...current, next]);
                  setImageUrl('');
                }}
              >
                <input
                  className={field}
                  placeholder="https://..."
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                />
                <button className="h-10 shrink-0 rounded-lg bg-slate-800 px-3 text-xs font-black uppercase">
                  Add
                </button>
              </form>
              {turfImages.map((url) => (
                <div key={url} className="flex items-center justify-between gap-3">
                  {/* Owner-supplied links are outside the Next image allow-list. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url.startsWith('https://') ? url : ''}
                    alt=""
                    className="h-16 w-24 rounded-lg object-cover"
                  />
                  <button
                    className="text-xs font-black text-rose-300"
                    disabled={removePhoto.isPending}
                    onClick={() => removePhoto.mutate(url)}
                  >
                    Remove
                  </button>
                </div>
              ))}
              <p className="text-xs text-slate-500">
                A pasted link is stored when you save the turf. An uploaded file is stored
                immediately.
              </p>
            </div>
          </section>
        )}

        {visibleTab === 'report' && can('VIEW_BOOKINGS') && (
          <section className={panel}>
            <h2 className="font-black">This month</h2>
            {metrics && (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <Stat label="Bookings" value={metrics.totalBookings} />
                <Stat label="Walk-ins" value={metrics.walkInBookings} />
                <Stat label="Collected" value={`৳${metrics.totalAdvanceReceived}`} />
                <Stat label="Due" value={`৳${metrics.totalDueAmount}`} />
              </div>
            )}
            <div className="flex gap-2">
              <button
                className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-black"
                onClick={() =>
                  ownerService
                    .downloadReport(turfId, 'excel')
                    .catch((error) => toast.error(getErrorMessage(error)))
                }
              >
                Excel
              </button>
              <button
                className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-black"
                onClick={() =>
                  ownerService
                    .downloadReport(turfId, 'pdf')
                    .catch((error) => toast.error(getErrorMessage(error)))
                }
              >
                PDF
              </button>
            </div>
          </section>
        )}
      </div>

      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4"
          onClick={() => {
            if (!rejecting) setRejectTarget(null);
          }}
        >
          <form
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-800 bg-[#0b1220] p-5 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
            onSubmit={(event) => {
              event.preventDefault();
              const reason = rejectReason.trim();
              if (!reason || rejecting) return;
              setRejecting(true);
              ownerService
                .rejectPayment(rejectTarget.id, reason)
                .then(() => {
                  toast.success('Payment rejected');
                  refreshBoard();
                  setRejectTarget(null);
                  setRejectReason('');
                })
                .catch((error) => toast.error(getErrorMessage(error)))
                .finally(() => setRejecting(false));
            }}
          >
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-rose-300">
                Reject payment
              </p>
              <h2 className="mt-1 text-lg font-black">Why reject {rejectTarget.name}?</h2>
              <p className="mt-1 text-xs text-slate-400">
                The booking will be cancelled and the slot will open again.
              </p>
            </div>
            <textarea
              autoFocus
              required
              maxLength={255}
              value={rejectReason}
              onChange={(event) => setRejectReason(event.target.value)}
              placeholder="TrxID not found, or the amount is wrong"
              className="h-24 w-full resize-none rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-rose-400/50"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="rounded-lg px-4 py-2 text-xs font-black text-slate-300"
                disabled={rejecting}
                onClick={() => setRejectTarget(null)}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!rejectReason.trim() || rejecting}
                className="rounded-lg bg-rose-500 px-4 py-2 text-xs font-black text-white disabled:opacity-40"
              >
                {rejecting ? 'Rejecting...' : 'Reject payment'}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl bg-slate-950 p-3">
      <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">{label}</p>
      <p className="text-lg font-black">{value ?? 0}</p>
    </div>
  );
}
