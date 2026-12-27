import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ParseIdPipe } from '../../../shared/pipes/parse-id.pipe';
import { ZodValidationPipe } from '../../../shared/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../../auth/http/authenticated-request';
import { CurrentUser } from '../../auth/http/current-user.decorator';
import { DbCancelOrder } from '../application/db-cancel-order';
import { DbLoadAccountOrders } from '../application/db-load-account-orders';
import { DbPlaceOrder } from '../application/db-place-order';
import type { Order, OrderPage } from '../domain/order';
import { listOrdersSchema, type ListOrdersQuery } from './order.schema';

@Controller('orders')
export class OrdersController {
  constructor(
    private readonly placeOrder: DbPlaceOrder,
    private readonly loadAccountOrders: DbLoadAccountOrders,
    private readonly cancelOrder: DbCancelOrder,
  ) {}

  @Post()
  create(@CurrentUser() user: AuthenticatedUser): Promise<Order> {
    return this.placeOrder.place(user.id);
  }

  @Get()
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(listOrdersSchema)) query: ListOrdersQuery,
  ): Promise<OrderPage> {
    return this.loadAccountOrders.load(user.id, query);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
  ): Promise<Order> {
    return this.loadAccountOrders.loadOne(user.id, id);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  cancel(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
  ): Promise<Order> {
    return this.cancelOrder.cancel(user.id, id);
  }
}
