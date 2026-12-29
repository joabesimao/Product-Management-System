import { Injectable } from '@nestjs/common';
import { NotFoundError } from '../../../shared/errors';
import { type Payment, PaymentStatus } from '../domain/payment';
import { PaymentRepository } from '../domain/payment.repository';

/** Stands in for the notification a real gateway sends when a Pix or boleto is paid. */
@Injectable()
export class DbSimulatePayment {
  constructor(private readonly paymentRepository: PaymentRepository) {}

  async simulate(
    accountId: number,
    orderId: number,
    id: number,
  ): Promise<Payment> {
    const payment = await this.paymentRepository.settle(
      accountId,
      orderId,
      id,
      PaymentStatus.APPROVED,
    );
    if (!payment) throw new NotFoundError('Payment');
    return payment;
  }
}
