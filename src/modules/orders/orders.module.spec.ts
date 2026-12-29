import { Test } from '@nestjs/testing';
import { PrismaService } from '../../infra/db/prisma/prisma-service';
import { OrdersModule } from './orders.module';
import { OrderRepository } from './domain/order.repository';
import { PaymentGateway } from './domain/payment-gateway';
import { PaymentRepository } from './domain/payment.repository';
import { AdminOrdersController } from './http/admin-orders.controller';
import { OrdersController } from './http/orders.controller';
import { OrderExpirationJob } from './jobs/order-expiration.job';
import { PrismaOrderRepository } from './infra/prisma-order.repository';
import { PrismaPaymentRepository } from './infra/prisma-payment.repository';
import { SimulatedPaymentGateway } from './infra/simulated-payment-gateway';

jest.mock('@nestjs/config', () => ({ ConfigService: class ConfigService {} }));

describe('OrdersModule', () => {
  it('resolves the controller and the Prisma repository', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [OrdersModule],
    })
      .overrideProvider(PrismaService)
      .useValue({})
      .overrideProvider(OrderExpirationJob)
      .useValue({})
      .compile();

    expect(moduleRef.get(OrdersController)).toBeInstanceOf(OrdersController);
    expect(moduleRef.get(AdminOrdersController)).toBeInstanceOf(
      AdminOrdersController,
    );
    expect(moduleRef.get(OrderRepository)).toBeInstanceOf(
      PrismaOrderRepository,
    );
    expect(moduleRef.get(PaymentRepository)).toBeInstanceOf(
      PrismaPaymentRepository,
    );
    expect(moduleRef.get(PaymentGateway)).toBeInstanceOf(
      SimulatedPaymentGateway,
    );
  });
});
