import { Controller, Get, Param, Query } from '@nestjs/common';
import { Role } from '../../../shared/constants/role';
import { Roles } from '../../../shared/decorators/roles.decorator';
import { ParseIdPipe } from '../../../shared/pipes/parse-id.pipe';
import { ZodValidationPipe } from '../../../shared/pipes/zod-validation.pipe';
import { DbLoadOrders } from '../application/db-load-orders';
import type { CustomerOrder, OrderPage } from '../domain/order';
import { listOrdersSchema, type ListOrdersQuery } from './order.schema';

@Roles([Role.ADMIN])
@Controller('admin/orders')
export class AdminOrdersController {
  constructor(private readonly loadOrders: DbLoadOrders) {}

  @Get()
  findAll(
    @Query(new ZodValidationPipe(listOrdersSchema)) query: ListOrdersQuery,
  ): Promise<OrderPage<CustomerOrder>> {
    return this.loadOrders.load(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIdPipe) id: number): Promise<CustomerOrder> {
    return this.loadOrders.loadOne(id);
  }
}
