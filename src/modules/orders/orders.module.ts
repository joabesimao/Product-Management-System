import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infra/nest/modules/prisma-module';
import { DbPlaceOrder } from './application/db-place-order';
import { OrderRepository } from './domain/order.repository';
import { OrdersController } from './http/orders.controller';
import { PrismaOrderRepository } from './infra/prisma-order.repository';

@Module({
  imports: [PrismaModule],
  controllers: [OrdersController],
  providers: [
    DbPlaceOrder,
    { provide: OrderRepository, useClass: PrismaOrderRepository },
  ],
})
export class OrdersModule {}
