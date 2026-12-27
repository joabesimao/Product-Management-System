import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infra/nest/modules/prisma-module';
import { DbLoadAccountOrders } from './application/db-load-account-orders';
import { DbLoadOrders } from './application/db-load-orders';
import { DbPlaceOrder } from './application/db-place-order';
import { OrderRepository } from './domain/order.repository';
import { AdminOrdersController } from './http/admin-orders.controller';
import { OrdersController } from './http/orders.controller';
import { PrismaOrderRepository } from './infra/prisma-order.repository';

@Module({
  imports: [PrismaModule],
  controllers: [OrdersController, AdminOrdersController],
  providers: [
    DbPlaceOrder,
    DbLoadAccountOrders,
    DbLoadOrders,
    { provide: OrderRepository, useClass: PrismaOrderRepository },
  ],
})
export class OrdersModule {}
