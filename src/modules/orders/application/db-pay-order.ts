import { Injectable } from '@nestjs/common';
import { NotFoundError } from '../../../shared/errors';
import type { Payment } from '../domain/payment';
import { type Charge, PaymentGateway } from '../domain/payment-gateway';
import { PaymentRepository } from '../domain/payment.repository';

export type PaymentInput = Pick<Charge, 'method' | 'cardToken'>;

@Injectable()
export class DbPayOrder {
  constructor(
    private readonly paymentRepository: PaymentRepository,
    private readonly paymentGateway: PaymentGateway,
  ) {}

  async pay(
    accountId: number,
    orderId: number,
    { method, cardToken }: PaymentInput,
  ): Promise<Payment> {
    const payment = await this.paymentRepository.open(
      accountId,
      orderId,
      method,
    );
    if (!payment) throw new NotFoundError('Order');

    // Outside the transaction: a real gateway takes time to answer, and the
    // order cannot stay locked meanwhile.
    const result = await this.paymentGateway.charge({
      paymentId: payment.id,
      amount: payment.amount,
      method,
      cardToken,
    });
    if (result.status === 'PENDING') {
      return this.paymentRepository.saveCode(payment.id, result.code);
    }
    const settled = await this.paymentRepository.settle(
      accountId,
      orderId,
      payment.id,
      result.status,
    );
    if (!settled) throw new NotFoundError('Payment');
    return settled;
  }
}
