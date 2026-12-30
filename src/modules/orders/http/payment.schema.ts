import { z } from 'zod';
import { PaymentMethod } from '../domain/payment';

export const payOrderSchema = z.discriminatedUnion('method', [
  z.object({ method: z.literal(PaymentMethod.PIX) }),
  z.object({ method: z.literal(PaymentMethod.BOLETO) }),
  z.object({
    method: z.literal(PaymentMethod.CARD),
    cardToken: z.string().min(1).max(100),
  }),
]);

export type PayOrderInput = z.infer<typeof payOrderSchema>;
