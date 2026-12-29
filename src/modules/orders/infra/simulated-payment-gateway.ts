import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { PaymentMethod } from '../domain/payment';
import {
  Charge,
  ChargeResult,
  PaymentGateway,
} from '../domain/payment-gateway';

export const APPROVED_CARD = 'test_card_approved';

// The bank 000 does not exist, so no bank accepts this line.
const boletoLine = (paymentId: number, amount: number): string => {
  const id = String(paymentId).padStart(10, '0');
  const cents = String(Math.round(amount * 100)).padStart(14, '0');
  return `00090.00009 ${id.slice(0, 5)}.${id.slice(5)}0 00000.000000 0 ${cents}`;
};

/** Moves no money. Replace it with a real provider to sell for real. */
@Injectable()
export class SimulatedPaymentGateway implements PaymentGateway {
  charge(charge: Charge): Promise<ChargeResult> {
    return Promise.resolve(this.answer(charge));
  }

  private answer({
    paymentId,
    amount,
    method,
    cardToken,
  }: Charge): ChargeResult {
    switch (method) {
      case PaymentMethod.CARD:
        return {
          status: cardToken === APPROVED_CARD ? 'APPROVED' : 'DECLINED',
        };
      case PaymentMethod.PIX:
        return { status: 'PENDING', code: `PIX-SIMULADO-${randomUUID()}` };
      case PaymentMethod.BOLETO:
        return { status: 'PENDING', code: boletoLine(paymentId, amount) };
    }
  }
}
