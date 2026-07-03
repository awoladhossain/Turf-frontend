import api from './api';

export interface SlotGenerationResponse {
  success: boolean;
  message: string;
  count?: number;
}

export interface SlotsCleanupResponse {
  success: boolean;
  message: string;
  count?: number;
}

export interface TurfImageUploadResponse {
  imageUrl: string;
}

export interface TurfImageDeleteResponse {
  success: boolean;
}

class AdminService {
  /**
   * Generate slots for all active turfs for the next 7 days.
   */
  async generateSlots(): Promise<SlotGenerationResponse> {
    const response = await api.post<SlotGenerationResponse>('/admin/slots/generate');
    return response.data;
  }

  /**
   * Generate slots for a specific turf for a number of days.
   */
  async generateSlotsForTurf(turfId: string, days?: number): Promise<SlotGenerationResponse> {
    const response = await api.post<SlotGenerationResponse>(
      `/admin/slots/generate/turf/${turfId}`,
      {},
      {
        params: days ? { days } : undefined,
      }
    );
    return response.data;
  }

  /**
   * Clean up old slots (e.g. unbooked slots in the past).
   */
  async cleanUpOldSlots(): Promise<SlotsCleanupResponse> {
    const response = await api.post<SlotsCleanupResponse>('/admin/slots/cleanup');
    return response.data;
  }

  /**
   * Upload an image for a specific turf.
   */
  async uploadTurfImage(turfId: string, imageFile: File): Promise<TurfImageUploadResponse> {
    const formData = new FormData();
    formData.append('image', imageFile);

    const response = await api.post<TurfImageUploadResponse>(
      `/admin/upload/turf/${turfId}/image`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  }

  /**
   * Delete an image from a specific turf.
   */
  async deleteTurfImage(turfId: string, imageUrl: string): Promise<TurfImageDeleteResponse> {
    const response = await api.delete<TurfImageDeleteResponse>(
      `/admin/upload/turf/${turfId}/image`,
      {
        data: { imageUrl },
      }
    );
    return response.data;
  }

  /**
   * Get dashboard overview statistics.
   */
  async getDashboardOverview(): Promise<import('@/types/admin.types').DashboardStats> {
    const response =
      await api.get<import('@/types/admin.types').DashboardStats>('/admin/dashboard');
    return response.data;
  }

  /**
   * Get revenue analytics for a period.
   */
  async getRevenueAnalytics(
    period: 'daily' | 'weekly' | 'monthly' = 'daily'
  ): Promise<import('@/types/admin.types').RevenueAnalytics[]> {
    const response = await api.get<import('@/types/admin.types').RevenueAnalytics[]>(
      '/admin/analytics/revenue',
      {
        params: { period },
      }
    );
    return response.data;
  }

  /**
   * Get list of users with pagination and search.
   */
  async getAllUsers(params: {
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<import('@/types/admin.types').PaginatedUsers> {
    const response = await api.get<import('@/types/admin.types').PaginatedUsers>('/admin/users', {
      params,
    });
    return response.data;
  }

  /**
   * Toggle user verification status.
   */
  async toggleUserStatus(userId: string): Promise<import('@/types/admin.types').AdminUser> {
    const response = await api.patch<import('@/types/admin.types').AdminUser>(
      `/admin/users/${userId}/toggle-status`
    );
    return response.data;
  }

  /**
   * Promote user to ADMIN.
   */
  async promoteUser(userId: string): Promise<import('@/types/admin.types').AdminUser> {
    const response = await api.post<import('@/types/admin.types').AdminUser>(
      `/admin/users/${userId}/promote`
    );
    return response.data;
  }

  /**
   * Demote admin to USER.
   */
  async demoteUser(userId: string): Promise<import('@/types/admin.types').AdminUser> {
    const response = await api.post<import('@/types/admin.types').AdminUser>(
      `/admin/users/${userId}/demote`
    );
    return response.data;
  }

  /**
   * Get list of bookings with pagination and filters.
   */
  async getAllBookings(params: {
    page?: number;
    limit?: number;
    status?: string;
    turfId?: string;
    dateFrom?: string;
    dateTo?: string;
  }): Promise<import('@/types/admin.types').PaginatedBookings> {
    const response = await api.get<import('@/types/admin.types').PaginatedBookings>(
      '/admin/bookings',
      {
        params,
      }
    );
    return response.data;
  }

  /**
   * Manually set booking status to COMPLETED.
   */
  async completeBooking(bookingId: string): Promise<import('@/types/booking.types').Booking> {
    const response = await api.patch<import('@/types/booking.types').Booking>(
      `/admin/bookings/${bookingId}/complete`
    );
    return response.data;
  }

  /**
   * Get analytics for a specific turf.
   */
  async getTurfAnalytics(turfId: string): Promise<import('@/types/admin.types').TurfAnalytics> {
    const response = await api.get<import('@/types/admin.types').TurfAnalytics>(
      `/admin/turfs/${turfId}/analytics`
    );
    return response.data;
  }

  /**
   * Get payment report with date range filters.
   */
  async getPaymentReport(params?: {
    dateFrom?: string;
    dateTo?: string;
  }): Promise<import('@/types/admin.types').PaymentReport> {
    const response = await api.get<import('@/types/admin.types').PaymentReport>(
      '/admin/payments/report',
      {
        params,
      }
    );
    return response.data;
  }

  /**
   * Get list of administrative audit logs.
   */
  async getAuditLogs(params?: {
    page?: number;
    limit?: number;
  }): Promise<import('@/types/admin.types').PaginatedAuditLogs> {
    const response = await api.get<import('@/types/admin.types').PaginatedAuditLogs>(
      '/admin/audit-logs',
      {
        params,
      }
    );
    return response.data;
  }
}

const adminService = new AdminService();
export default adminService;
