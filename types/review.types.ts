export interface Review {
  id: string;
  rating: number;
  comment?: string | null;
  createdAt: string;
  userName?: string;
  user?: {
    name: string;
  };
}

export interface CreateReviewDto {
  bookingId: string;
  rating: number;
  comment?: string;
}

export interface PaginatedReviews {
  data: Review[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
