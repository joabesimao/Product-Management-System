import type { PaymentMethod, PaymentOutcome } from './payment';

export interface Charge {
  paymentId: number;
  amount: number;
  method: PaymentMethod;
  cardToken?: string;
}

export type ChargeResult =
  | { status: PaymentOutcome }
  | { status: 'PENDING'; code: string };

export abstract class PaymentGateway {
  abstract charge(charge: Charge): Promise<ChargeResult>;
}
