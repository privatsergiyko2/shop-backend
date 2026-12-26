import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  UseGuards,
  Param,
  Query,
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { JwtAuthGuard } from '../auth/jwt-auth/jwt-auth.guard';
import { Request } from 'express';
import { CreateOrderDto } from './dto/create-order.dto';

@Controller('orders')
export class OrdersController {
  constructor(private readonly orderService: OrdersService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async createOrder(
    @Body() createOrderDto: CreateOrderDto,
    @Req() request: Request & { user: { userId: string } },
  ) {
    const userId = request.user.userId;
    return this.orderService.createOrder(createOrderDto, userId);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async getOrderById(
    @Param('id') orderId: string,
    @Req() request: Request & { user: { userId: string } },
  ) {
    return this.orderService.findOrderById(orderId, request.user.userId);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  findMyOrders(
    @Req() request: Request & { user: { userId: string } },
    @Query('page') page: string,
    @Query('limit') limit: string,
    @Query('sort') sort: string,
  ) {
    const parsedPage = Number(page);
    const parsedLimit = Number(limit);
    const currentPage =
      Number.isInteger(parsedPage) && parsedPage > 0
        ? parsedPage
        : 1;
    const currentLimit =
      Number.isInteger(parsedLimit) &&
      parsedLimit > 0 &&
      parsedLimit <= 100
        ? parsedLimit
        : 6;

    const currentSort = sort === 'oldest' ? 'oldest' : 'newest';

    return this.orderService.findMyOrders(
      request.user.userId,
      currentPage,
      currentLimit,
      currentSort
    );
  }
}
