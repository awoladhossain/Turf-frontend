import api from './api';

export interface OwnedTurf {
  id: string;
  name: string;
  city: string;
  address: string;
}

export interface MineResponse {
  owned: OwnedTurf[];
  staff: { id: string; turf: OwnedTurf; permissions: string[] }[];
}

export interface OwnerBooking {
  id: string;
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
  channel: 'PLAYER' | 'WALK_IN' | 'REQUEST';
  paymentStatus: string;
  totalAmount: string | number;
  advanceAmount?: string | number;
  dueAmount?: string | number;
  customerName?: string | null;
  customerPhone?: string | null;
  paymentProvider?: string | null;
  senderNumber?: string | null;
  transactionId?: string | null;
  notes?: string | null;
  turf?: { id: string; name: string };
  slot?: { startTime: string; endTime: string; date: string };
  user?: { name: string; phone?: string } | null;
}

export interface PaymentMethod {
  id: string;
  provider: string;
  accountType: string;
  accountNumber: string;
  instruction?: string | null;
  qrCodeUrl?: string | null;
  isActive: boolean;
}

export interface StaffMember {
  id: string;
  permissions: string[];
  user: { id: string; name: string; phone: string };
}

export interface EmployeeRow {
  id: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  notes?: string | null;
  designation: string;
  baseSalary: string | number;
}

export interface EmployeeDetail extends EmployeeRow {
  stats?: { totalSalaryPaid?: string | number; totalLeavesTaken?: string | number };
  salaries?: SalaryRow[];
  leaves?: LeaveRow[];
}

export interface SalarySummary {
  totalRecords: number;
  paid: {
    count: number;
    totalNetAmount: string | number;
    totalBonus: string | number;
    totalDeductions: string | number;
  };
  pending: { count: number; totalNetAmount: string | number };
}

export interface LeaveSummary {
  totalApprovedLeavesCount: number;
  totalApprovedDaysCount: number;
  byType: { leaveType: string; count: number; days: number }[];
}

export interface SalaryRow {
  id: string;
  month: number;
  year: number;
  netAmount: string | number;
  status: string;
  employee?: { name: string };
}

export interface LeaveRow {
  id: string;
  startDate: string;
  endDate: string;
  leaveType: string;
  status: string;
  reason?: string | null;
  employee?: { name: string };
}

export interface SalaryDetail {
  id: string;
  month: number;
  year: number;
  baseAmount: string | number;
  bonus: string | number;
  deductions: string | number;
  netAmount: string | number;
  status: string;
  paymentMethod?: string | null;
  paymentDate?: string | null;
  notes?: string | null;
  employee?: { name: string; designation?: string | null; phone?: string | null };
  paidBy?: { name: string; email?: string | null } | null;
}

export interface LeaveDetail {
  id: string;
  startDate: string;
  endDate: string;
  daysCount: number;
  leaveType: string;
  status: string;
  reason?: string | null;
  employee?: { name: string; designation?: string | null; phone?: string | null };
  approvedBy?: { name: string; email?: string | null } | null;
}

const ownerService = {
  mine: async () => (await api.get<MineResponse>('/turfs/mine')).data,

  bookings: async (page = 1) =>
    (
      await api.get<{ data: OwnerBooking[]; meta: { total: number; totalPages: number } }>(
        '/bookings/owned',
        { params: { page, limit: 20 } }
      )
    ).data,

  confirm: async (id: string) => (await api.patch(`/bookings/${id}/confirm`)).data,

  verifyPayment: async (id: string, receivedAmount?: number) =>
    (
      await api.patch(
        `/bookings/${id}/verify-payment`,
        receivedAmount != null ? { receivedAmount } : {}
      )
    ).data,

  rejectPayment: async (id: string, reason: string) =>
    (await api.patch(`/bookings/${id}/reject-payment`, { reason })).data,

  cancel: async (id: string) => (await api.patch(`/bookings/${id}/cancel`)).data,

  walkIn: async (body: {
    turfId: string;
    slotId: string;
    date: string;
    customerName: string;
    customerPhone: string;
  }) => (await api.post('/bookings/walk-in', body)).data,

  requestSlot: async (
    turfId: string,
    body: {
      slotId: string;
      date: string;
      customerName: string;
      customerPhone: string;
      notes?: string;
      paymentProvider?: string;
      senderNumber?: string;
      transactionId?: string;
      advanceAmount?: number;
    }
  ) => (await api.post(`/turfs/${turfId}/requests`, body)).data,

  blockSlot: async (turfId: string, slotId: string, isBlocked: boolean, reason?: string) =>
    (await api.patch(`/turfs/${turfId}/slots/${slotId}/block`, { isBlocked, reason })).data,

  customSlot: async (
    turfId: string,
    body: { date: string; startTime: string; endTime: string; customPrice?: number }
  ) => (await api.post(`/turfs/${turfId}/slots`, body)).data,

  deleteSlot: async (turfId: string, slotId: string) =>
    (await api.delete(`/turfs/${turfId}/slots/${slotId}`)).data,

  generateSlots: async (turfId: string, days: number) =>
    (await api.post(`/turfs/${turfId}/slots/generate`, { days })).data,

  paymentMethods: async (turfId: string, includeInactive = true) =>
    (
      await api.get<PaymentMethod[]>(`/turfs/${turfId}/payment-methods`, {
        params: includeInactive ? { all: 'true' } : undefined,
      })
    ).data,

  addPaymentMethod: async (
    turfId: string,
    body: { provider: string; accountNumber: string; instruction?: string; qrCodeUrl?: string }
  ) => (await api.post(`/turfs/${turfId}/payment-methods`, body)).data,

  updatePaymentMethod: async (
    turfId: string,
    methodId: string,
    body: {
      provider?: string;
      accountNumber?: string;
      instruction?: string;
      qrCodeUrl?: string;
      isActive?: boolean;
    }
  ) => (await api.patch(`/turfs/${turfId}/payment-methods/${methodId}`, body)).data,

  deletePaymentMethod: async (turfId: string, methodId: string) =>
    (await api.delete(`/turfs/${turfId}/payment-methods/${methodId}`)).data,

  staff: async (turfId: string) => (await api.get<StaffMember[]>(`/turfs/${turfId}/staff`)).data,

  addStaff: async (turfId: string, phone: string, permissions: string[]) =>
    (await api.post(`/turfs/${turfId}/staff`, { phone, permissions })).data,

  updateStaff: async (turfId: string, userId: string, permissions: string[]) =>
    (await api.patch(`/turfs/${turfId}/staff/${userId}`, { permissions })).data,

  removeStaff: async (turfId: string, userId: string) =>
    (await api.delete(`/turfs/${turfId}/staff/${userId}`)).data,

  employees: async (turfId: string) =>
    (
      await api.get<{ data: EmployeeRow[] }>(`/turfs/${turfId}/employees`, {
        params: { isActive: 'true', limit: 50 },
      })
    ).data,

  employee: async (turfId: string, employeeId: string) =>
    (await api.get<EmployeeDetail>(`/turfs/${turfId}/employees/${employeeId}`)).data,

  addEmployee: async (
    turfId: string,
    body: {
      name: string;
      phone?: string;
      designation: string;
      baseSalary: number;
      joiningDate: string;
    }
  ) => (await api.post(`/turfs/${turfId}/employees`, body)).data,

  updateEmployee: async (
    turfId: string,
    employeeId: string,
    body: { name?: string; phone?: string; designation?: string; baseSalary?: number }
  ) => (await api.patch(`/turfs/${turfId}/employees/${employeeId}`, body)).data,

  deleteEmployee: async (turfId: string, employeeId: string) =>
    (await api.delete(`/turfs/${turfId}/employees/${employeeId}`)).data,

  salaries: async (turfId: string) =>
    (await api.get<{ data: SalaryRow[] }>(`/turfs/${turfId}/salaries`, { params: { limit: 50 } }))
      .data,

  paySalary: async (
    turfId: string,
    employeeId: string,
    body: {
      month: number;
      year: number;
      bonus?: number;
      deductions?: number;
      status: 'PAID' | 'PENDING';
    }
  ) =>
    (
      await api.post(`/turfs/${turfId}/employees/${employeeId}/salaries`, {
        ...body,
        paymentMethod: 'CASH',
      })
    ).data,

  updateSalary: async (
    turfId: string,
    salaryId: string,
    body: { status?: 'PAID' | 'PENDING'; bonus?: number; deductions?: number }
  ) => (await api.patch(`/turfs/${turfId}/salaries/${salaryId}`, body)).data,

  salarySummary: async (turfId: string) =>
    (await api.get<SalarySummary>(`/turfs/${turfId}/salaries/summary`)).data,

  deleteSalary: async (turfId: string, salaryId: string) =>
    (await api.delete(`/turfs/${turfId}/salaries/${salaryId}`)).data,

  salary: async (turfId: string, salaryId: string) =>
    (await api.get<SalaryDetail>(`/turfs/${turfId}/salaries/${salaryId}`)).data,

  leaves: async (turfId: string) =>
    (await api.get<{ data: LeaveRow[] }>(`/turfs/${turfId}/leaves`, { params: { limit: 50 } }))
      .data,

  recordLeave: async (
    turfId: string,
    employeeId: string,
    body: {
      startDate: string;
      endDate: string;
      leaveType: string;
      reason?: string;
      status?: string;
    }
  ) => (await api.post(`/turfs/${turfId}/employees/${employeeId}/leaves`, body)).data,

  updateLeave: async (
    turfId: string,
    leaveId: string,
    status: 'APPROVED' | 'REJECTED' | 'PENDING'
  ) => (await api.patch(`/turfs/${turfId}/leaves/${leaveId}`, { status })).data,

  leaveSummary: async (turfId: string) =>
    (await api.get<LeaveSummary>(`/turfs/${turfId}/leaves/summary`)).data,

  deleteLeave: async (turfId: string, leaveId: string) =>
    (await api.delete(`/turfs/${turfId}/leaves/${leaveId}`)).data,

  leave: async (turfId: string, leaveId: string) =>
    (await api.get<LeaveDetail>(`/turfs/${turfId}/leaves/${leaveId}`)).data,

  report: async (turfId: string) => (await api.get(`/turfs/${turfId}/reports/summary`)).data,

  downloadReport: async (turfId: string, kind: 'excel' | 'pdf') => {
    const response = await api.get(`/turfs/${turfId}/reports/export/${kind}`, {
      responseType: 'blob',
    });
    const blob = response.data as Blob;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = kind === 'pdf' ? 'turf-report.pdf' : 'turf-report.xlsx';
    link.click();
    URL.revokeObjectURL(url);
  },
};

export default ownerService;
