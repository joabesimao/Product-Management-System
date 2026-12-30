import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../infra/db/prisma/prisma-service';
import { TRANSACTION_OPTIONS } from '../../../infra/db/prisma/transaction-options';
import { InvalidOrderStatusError } from '../../../shared/errors';
import { OrderStatus } from '../domain/order';
import {
  Payment,
  PaymentMethod,
  PaymentOutcome,
  PaymentStatus,
  settle,
} from '../domain/payment';
import { PaymentRepository } from '../domain/payment.repository';
import { toPayment } from './to-payment';

interface OrderRow {
  status: OrderStatus;
  total: Prisma.Decimal;
}

// Payment, cancellation and expiration all lock the order first, so only one
// of them decides its status.
const lockOrder = async (
  tx: Prisma.TransactionClient,
  accountId: number,
  id: number,
): Promise<OrderRow | undefined> => {
  const [order] = await tx.$queryRaw<OrderRow[]>`
    SELECT "status", "total"
    FROM "Order"
    WHERE "id" = ${id} AND "accountId" = ${accountId}
    FOR NO KEY UPDATE`;
  return order;
};

@Injectable()
export class PrismaPaymentRepository implements PaymentRepository {
  constructor(private readonly prisma: PrismaService) {}

  open(
    accountId: number,
    orderId: number,
    method: PaymentMethod,
  ): Promise<Payment | null> {
    return this.prisma.$transaction(async (tx) => {
      const order = await lockOrder(tx, accountId, orderId);
      if (!order) return null;
      if (order.status !== OrderStatus.PENDING) {
        throw new InvalidOrderStatusError(order.status, OrderStatus.PAID);
      }
      await tx.payment.updateMany({
        where: { orderId, status: PaymentStatus.PENDING },
        data: { status: PaymentStatus.CANCELLED },
      });
      return toPayment(
        await tx.payment.create({
          data: { orderId, method, amount: order.total },
        }),
      );
    }, TRANSACTION_OPTIONS);
  }

  async saveCode(id: number, code: string): Promise<Payment> {
    return toPayment(
      await this.prisma.payment.update({ where: { id }, data: { code } }),
    );
  }

  settle(
    accountId: number,
    orderId: number,
    id: number,
    outcome: PaymentOutcome,
  ): Promise<Payment | null> {
    return this.prisma.$transaction(async (tx) => {
      const order = await lockOrder(tx, accountId, orderId);
      const payment =
        order && (await tx.payment.findUnique({ where: { id, orderId } }));
      if (!payment) return null;

      const status = settle(order.status, payment.status, outcome);
      if (status === payment.status) return toPayment(payment);

      if (status === PaymentStatus.APPROVED) {
        await tx.order.update({
          where: { id: orderId },
          data: { status: OrderStatus.PAID },
          select: { id: true },
        });
      }
      return toPayment(
        await tx.payment.update({ where: { id }, data: { status } }),
      );
    }, TRANSACTION_OPTIONS);
  }
}
