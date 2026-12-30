import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infra/nest/modules/prisma-module';
import { DbCancelOrder } from './application/db-cancel-order';
import { DbChangeOrderStatus } from './application/db-change-order-status';
import { DbExpireOrders } from './application/db-expire-orders';
import { DbLoadAccountOrders } from './application/db-load-account-orders';
import { DbLoadOrders } from './application/db-load-orders';
import { DbPayOrder } from './application/db-pay-order';
import { DbPlaceOrder } from './application/db-place-order';
import { DbSimulatePayment } from './application/db-simulate-payment';
import { OrderRepository } from './domain/order.repository';
import { PaymentGateway } from './domain/payment-gateway';
import { PaymentRepository } from './domain/payment.repository';
import { AdminOrdersController } from './http/admin-orders.controller';
import { OrdersController } from './http/orders.controller';
import { PaymentsController } from './http/payments.controller';
import { OrderExpirationJob } from './jobs/order-expiration.job';
import { PrismaOrderRepository } from './infra/prisma-order.repository';
import { PrismaPaymentRepository } from './infra/prisma-payment.repository';
import { SimulatedPaymentGateway } from './infra/simulated-payment-gateway';

@Module({
  imports: [PrismaModule],
  controllers: [OrdersController, AdminOrdersController, PaymentsController],
  providers: [
    DbPlaceOrder,
    DbLoadAccountOrders,
    DbLoadOrders,
    DbCancelOrder,
    DbChangeOrderStatus,
    DbExpireOrders,
    DbPayOrder,
    DbSimulatePayment,
    OrderExpirationJob,
    { provide: OrderRepository, useClass: PrismaOrderRepository },
    { provide: PaymentRepository, useClass: PrismaPaymentRepository },
    { provide: PaymentGateway, useClass: SimulatedPaymentGateway },
  ],
})
export class OrdersModule {}
