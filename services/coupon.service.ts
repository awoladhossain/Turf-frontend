import api from './api';
import {
  Coupon,
  CreateCouponDto,
  ValidateCouponResponse,
  PaginatedCoupons,
} from '@/types/coupon.types';

class CouponService {
  /**
   * Validate a coupon code against a booking amount.
   */
  async validateCoupon(code: string, bookingAmount: number): Promise<ValidateCouponResponse> {
    const response = await api.post<ValidateCouponResponse>('/coupons/validate', {
      code,
      bookingAmount,
    });
    return response.data;
  }

  /**
   * Create a new coupon (Admin only).
   */
  async createCoupon(dto: CreateCouponDto): Promise<Coupon> {
    const response = await api.post<Coupon>('/coupons', dto);
    return response.data;
  }

  /**
   * Get all coupons with pagination (Admin only).
   */
  async getAllCoupons(params?: { page?: number; limit?: number }): Promise<PaginatedCoupons> {
    const response = await api.get<PaginatedCoupons>('/coupons', {
      params,
    });
    return response.data;
  }

  /**
   * Get coupon details by ID (Admin only).
   */
  async getActiveCoupons(): Promise<Coupon[]> {
    const response = await api.get<Coupon[]>('/coupons/active');
    return response.data;
  }

  async getCouponById(id: string): Promise<Coupon> {
    const response = await api.get<Coupon>(`/coupons/${id}`);
    return response.data;
  }

  /**
   * Update an existing coupon (Admin only).
   */
  async updateCoupon(id: string, dto: Partial<CreateCouponDto>): Promise<Coupon> {
    const response = await api.patch<Coupon>(`/coupons/${id}`, dto);
    return response.data;
  }

  /**
   * Toggle coupon active status (Admin only).
   */
  async toggleCouponActive(id: string): Promise<Coupon> {
    const response = await api.patch<Coupon>(`/coupons/${id}/toggle-active`);
    return response.data;
  }

  /**
   * Delete a coupon by ID (Admin only).
   */
  async deleteCoupon(id: string): Promise<{ success: boolean }> {
    const response = await api.delete<{ success: boolean }>(`/coupons/${id}`);
    return response.data;
  }
}

const couponService = new CouponService();
export default couponService;
