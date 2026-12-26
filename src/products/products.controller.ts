import {
  Controller,
  Get,
  Param,
  Delete,
  Patch,
  Body,
  Post,
  NotFoundException,
  Query,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Product } from '../schemas/product.schema';
import { Counter } from '../schemas/counter.schema';
import { UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth/jwt-auth.guard';
import { AdminGuard } from '../auth/admin/admin.guard';

@Controller('products')
export class ProductsController {
  constructor(
    @InjectModel(Product.name)
    private readonly productModel: Model<Product>,
  ) {}



  @Get()
  async getProducts(
    @Query('favorites') favorites: string,
    @Query('page') page: string,
    @Query('search') search: string,
    @Query('category') category: string,
    @Query('minPrice') minPrice: string,
    @Query('maxPrice') maxPrice: string,
    @Query('minRating') minRating: string,
    @Query('availability') availability: string,
    @Query('sort') sort: string,
    @Query('limit') limitParam: string,
  ) {
    const filter: any = {};

    // Пагінація
    const parsedPage = Number(page);
    const currentPage =
      Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

    // const limit = 15;
    const parsedLimit = Number(limitParam);

    const limit =
      Number.isInteger(parsedLimit) &&
      parsedLimit > 0 &&
      parsedLimit <= 100
        ? parsedLimit
        : 15;

    const skip = (currentPage - 1) * limit;

    // Favorites
    if (Number(favorites)) {
      filter['favorite'] = true;
    }

    // Пошук за назвою
    if (search?.trim()) {
      const escapedSearch = search
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

      filter['title'] = {
        $regex: escapedSearch,
        $options: 'i',
      };
    }

    // Категорія
    if (category) {
      filter['category'] = category;
    }

    // Мінімальна ціна
    if (
      minPrice !== undefined &&
      minPrice !== '' &&
      Number.isFinite(Number(minPrice)) &&
      Number(minPrice) >= 0
    ) {
      filter['price'] = { $gte: Number(minPrice) };
    }

    // Максимальна ціна
    if (
      maxPrice !== undefined &&
      maxPrice !== '' &&
      Number.isFinite(Number(maxPrice)) &&
      Number(maxPrice) >= 0
    ) {
      filter['price'] = {
        ...filter['price'],
        $lte: Number(maxPrice),
      };
    }

    // Мінімальний рейтинг
    if (
      minRating !== undefined &&
      minRating !== '' &&
      Number.isFinite(Number(minRating)) &&
      Number(minRating) >= 0 &&
      Number(minRating) <= 5
    ) {
      filter['rating'] = { $gte: Number(minRating) };
    }

    // Наявність
    if (availability === 'inStock') {
      filter['stock'] = { $gt: 0 };
    }

    if (availability === 'lowStock') {
      filter['stock'] = {
        $gt: 0,
        $lte: 5,
      };
    }

    // Сортування за замовчуванням
    let sortFilter: Record<string, 1 | -1> = {
      createdAt: -1,
      _id: -1,
    };

    if (sort === 'price-asc') {
      sortFilter = { price: 1, _id: 1 };
    }

    if (sort === 'price-desc') {
      sortFilter = { price: -1, _id: -1 };
    }

    if (sort === 'rating-desc') {
      sortFilter = { rating: -1, _id: -1 };
    }

    if (sort === 'name-asc') {
      sortFilter = { title: 1, _id: 1 };
    }

    if (sort === 'name-desc') {
      sortFilter = { title: -1, _id: -1 };
    }

    if (sort === 'oldest') {
      sortFilter = { createdAt: -1, _id: 1 };
    }

    // Створюємо MongoDB-запит
    const query = this.productModel.find(filter).sort(sortFilter);

    // Пагінація лише тоді, коли передали page
    if (page !== undefined) {
      query.skip(skip).limit(limit);
    }

    // Загальна кількість товарів після фільтрації
    const total = await this.productModel.countDocuments(filter);

    const rating45Count = await this.productModel.countDocuments({
      rating: { $gte: 4.5 },
    });
    const rating40Count = await this.productModel.countDocuments({
      rating: { $gte: 4 },
    });
    const rating30Count = await this.productModel.countDocuments({
      rating: { $gte: 3 },
    });
    const rating20Count = await this.productModel.countDocuments({
      rating: { $gte: 2 },
    });

    const ratingCounts = {
      4.5: rating45Count,
      4.0: rating40Count,
      3.0: rating30Count,
      2.0: rating20Count,
    };

    const inStockCount = await this.productModel.countDocuments({
      stock: { $gt: 0 },
    });

    const lowStockCount = await this.productModel.countDocuments({
      stock: {
        $gt: 0,
        $lte: 5,
      },
    });

    const availabilityCounts = {
      inStock: inStockCount,
      lowStock: lowStockCount,
    };

    const categoryCounts = await this.productModel.aggregate([
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
        },
      },
    ]);

    const mostExpensiveProduct = await this.productModel
      .findOne()
      .sort({ price: -1 });

    const priceLimit = mostExpensiveProduct?.price ?? 0;


    return {
      products: await query,
      total,
      priceLimit,
      categoryCounts,
      ratingCounts,
      availabilityCounts,
    };
  }

  @Get(':id')
  async getProductById(@Param('id') id: string) {
    return await this.productModel.findOne({
      _id: id,
    });
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async updateProduct(@Param('id') id: string, @Body() body: Partial<Product>) {
    const productUpdate = await this.productModel.findByIdAndUpdate(id, body, {
      new: true,
    });
    if (!productUpdate) {
      throw new NotFoundException('Product not found');
    }
    return productUpdate;
  }

  @Post('add')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async addProduct(@Body() body: any) {
    return await this.productModel.create(body);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async deleteProduct(@Param('id') id: string) {
    const deleteProd = await this.productModel.findByIdAndDelete(id);
    if (!deleteProd) {
      throw new NotFoundException();
    }
    return deleteProd;
  }
}
