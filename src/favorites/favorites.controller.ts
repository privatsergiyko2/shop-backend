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
import { FavoritesService } from './favorites.service';
import { JwtAuthGuard } from '../auth/jwt-auth/jwt-auth.guard';
import { Request } from 'express';

@Controller('favorites')
@UseGuards(JwtAuthGuard)
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  @Get()
  getFavorites(@Req() request: Request & { user: { userId: string } }) {
    const userId = request.user.userId;
    return this.favoritesService.getFavorites(userId);
  }

  @Get('paginated')
  getPaginatedFavorites(
    @Req() request: Request & { user: { userId: string } },
    @Query('page') page: string,
    @Query('limit') limit: string,
  ) {
    const userId = request.user.userId;
    const parsedPage = Number(page);
    const parsedLimit = Number(limit);

    const currentPage =
      Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

    const currentLimit =
      Number.isInteger(parsedLimit) && parsedLimit > 0 && parsedLimit <= 100
        ? parsedLimit
        : 15;

   return this.favoritesService.getPaginatedFavorites(
     userId,
     currentPage,
     currentLimit,
   )
  }

  @Post()
  addFavorite(
    @Req() request: Request & { user: { userId: string } },
    @Body('productId') productId: string,
  ) {
    const userId = request.user.userId;
    return this.favoritesService.addFavorite(productId, userId);
  }

  @Delete(':productId')
  deleteFavorite(
    @Req() request: Request & { user: { userId: string } },
    @Param('productId') productId: string,
  ) {
    const userId = request.user.userId;
    return this.favoritesService.deleteFavorite(productId, userId);
  }
}
