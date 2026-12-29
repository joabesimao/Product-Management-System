import type { Payment as PaymentRecord } from '@prisma/client';
import type { Payment } from '../domain/payment';

export const toPayment = ({
  id,
  method,
  status,
  amount,
  code,
  createdAt,
}: PaymentRecord): Payment => ({
  id,
  method,
  status,
  amount: amount.toNumber(),
  code,
  createdAt,
});
