import type { Payment, PaymentMethod, PaymentOutcome } from './payment';

export abstract class PaymentRepository {
  abstract open(
    accountId: number,
    orderId: number,
    method: PaymentMethod,
  ): Promise<Payment | null>;
  abstract saveCode(id: number, code: string): Promise<Payment>;
  abstract settle(
    accountId: number,
    orderId: number,
    id: number,
    outcome: PaymentOutcome,
  ): Promise<Payment | null>;
}
