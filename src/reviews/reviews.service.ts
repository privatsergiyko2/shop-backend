import { Inject, Injectable, Param, Query } from '@nestjs/common';
import { Review } from './review.schema/review.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { AuthService } from '../auth/auth.service';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectModel(Review.name) private readonly reviewModel: Model<Review>,
    private readonly authService: AuthService,
  ) {}

  async getReviews() {
    const reviews = await this.reviewModel.find();
    return reviews;
  }


  async getPaginatedReviews(
    page: number,
    limit: number,
    sort: string = 'newest'
  ) {
    const skip = (page - 1) * limit;
    const total = await this.reviewModel.countDocuments({

    });

    const sortOptions = {
      newest: { date: -1, _id: -1 },
      oldest: { date: 1, _id: 1 },
      'rating-desc': { rating: -1, _id: -1 },
      'rating-asc': { rating: 1, _id: -1 },
      'product-asc': { productTitle: 1, _id: -1 },
      'product-desc': { productTitle: -1, _id: -1 },
    } as const;

    const sortConfig =
      sortOptions[sort as keyof typeof sortOptions] ?? sortOptions.newest;

    const reviews = await this.reviewModel
      .find({})
      .sort(sortConfig)
      .skip(skip)
      .limit(limit);

    return {
      total,
      reviews,
    };

  }

  async addReview(review: Review) {
    const newReview = this.reviewModel.create(review);

    return newReview;
  }

  async getReviewsByProduct(productId: string, page: number, limit: number) {
    const skip = (page - 1) * limit;
    const total = await this.reviewModel.countDocuments({
      productId: productId,
    });
    const reviews = await this.reviewModel
      .find({ productId: productId })
      .sort({ _id: -1 })
      .skip(skip)
      .limit(limit);

    return {
      total,
      reviews,
    };
  }

  async deleteReview(id: string, userId: string) {
    const review = await this.reviewModel.findById(id);

    if (!review) {
      throw new NotFoundException('Review not found');
    }

    const user = await this.authService.findUserById(userId);

    if (!user) {
      throw new ForbiddenException('User not found');
    }

    if (review.userId !== userId && user.role !== 1) {
      throw new ForbiddenException('You cannot delete this review');
    }

    return this.reviewModel.findByIdAndDelete(id);
  }
}
