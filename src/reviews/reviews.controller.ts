import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ReviewsService } from './reviews.service';
import { Review } from './review.schema/review.schema';
import { CreateReviewDto } from './dto/create-review.dto/create-review.dto';
import { JwtAuthGuard } from '../auth/jwt-auth/jwt-auth.guard';
import { Request } from 'express';

@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get()
  getReviews() {
    return this.reviewsService.getReviews();
  }

  @Get('paginated')
  getPaginatedReviews(
    @Query('page') page: string,
    @Query('limit') limit: string,
    @Query('sort') sort?: string,
  ) {
    const parsedPage = Number(page);
    const parsedLimit = Number(limit);

    const currentPage =
      Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

    const currentLimit =
      Number.isInteger(parsedLimit) && parsedLimit > 0 && parsedLimit <= 100
        ? parsedLimit
        : 15;

    return this.reviewsService.getPaginatedReviews(
      currentPage,
      currentLimit,
      sort
    );
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  addReview(
    @Body() createReviewDto: CreateReviewDto,
    @Req() req: Request & { user: { userId: string } },
  ) {
    return this.reviewsService.addReview({
      ...createReviewDto,
      userId: req.user.userId,
    });
  }

  @Get('product/:productId')
  getReviewsByProduct(
    @Param('productId') productId: string,
    @Query('page') page: string,
    @Query('limit') limit: string,
  ) {
    const parsedPage = Number(page);
    const parsedLimit = Number(limit);

    const currentPage =
      Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

    const currentLimit =
      Number.isInteger(parsedLimit) && parsedLimit > 0 && parsedLimit <= 100
        ? parsedLimit
        : 6;

    return this.reviewsService.getReviewsByProduct(
      productId,
      currentPage,
      currentLimit,
    );
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  deleteReview(
    @Param('id') id: string,
    @Req() req: Request & { user: { userId: string } },
  ) {
    const userId = req.user.userId;
    return this.reviewsService.deleteReview(id, userId);
  }
}
