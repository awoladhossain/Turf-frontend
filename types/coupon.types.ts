export type DiscountType = 'PERCENTAGE' | 'FIXED';

export interface Coupon {
  id: string;
  code: string;
  description?: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount: number;
  usageLimit?: number;
  userUsageLimit: number;
  validFrom: string;
  validUntil: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: {
    couponUsages: number;
  };
}

export interface CreateCouponDto {
  code: string;
  description?: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount: number;
  usageLimit?: number;
  userUsageLimit?: number;
  validFrom: string;
  validUntil: string;
  isActive?: boolean;
}

export interface ValidateCouponDto {
  code: string;
  bookingAmount: number;
}

export interface ValidateCouponResponse {
  couponId: string;
  code: string;
  discountType: DiscountType;
  discountValue: number;
  originalAmount: number;
  discount: number;
  finalAmount: number;
}

export interface PaginatedCoupons {
  data: Coupon[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
