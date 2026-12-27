import { Controller, Post } from '@nestjs/common';
import type { AuthenticatedUser } from '../../auth/http/authenticated-request';
import { CurrentUser } from '../../auth/http/current-user.decorator';
import { DbPlaceOrder } from '../application/db-place-order';
import type { Order } from '../domain/order';

@Controller('orders')
export class OrdersController {
  constructor(private readonly placeOrder: DbPlaceOrder) {}

  @Post()
  create(@CurrentUser() user: AuthenticatedUser): Promise<Order> {
    return this.placeOrder.place(user.id);
  }
}
