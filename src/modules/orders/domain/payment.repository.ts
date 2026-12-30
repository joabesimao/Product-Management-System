import type { Payment, PaymentMethod, PaymentOutcome } from './payment';

export abstract class PaymentRepository {
  /** Opens a payment for a pending order and cancels the previous one. */
  abstract open(
    accountId: number,
    orderId: number,
    method: PaymentMethod,
  ): Promise<Payment | null>;
  abstract saveCode(id: number, code: string): Promise<Payment>;
  /** Records the answer of the gateway and pays the order when approved. */
  abstract settle(
    accountId: number,
    orderId: number,
    id: number,
    outcome: PaymentOutcome,
  ): Promise<Payment | null>;
}
