import api from './api';
import { CreateReviewDto, Review, PaginatedReviews } from '@/types/review.types';

class ReviewService {
  /**
   * Submit a review for a completed booking.
   */
  async submitReview(dto: CreateReviewDto): Promise<Review> {
    const response = await api.post<Review>('/review', dto);
    return response.data;
  }

  /**
   * Get reviews for a specific turf.
   */
  async getReviewsForTurf(
    turfId: string,
    page: number = 1,
    limit: number = 10
  ): Promise<PaginatedReviews> {
    const response = await api.get<PaginatedReviews>(`/review/turf/${turfId}`, {
      params: { page, limit },
    });
    return response.data;
  }
}

const reviewService = new ReviewService();
export default reviewService;
