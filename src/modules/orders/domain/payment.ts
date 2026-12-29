import { OrderStatus } from './order';

export const PaymentMethod = {
  PIX: 'PIX',
  CARD: 'CARD',
  BOLETO: 'BOLETO',
} as const;

export type PaymentMethod = (typeof PaymentMethod)[keyof typeof PaymentMethod];

export const PaymentStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  DECLINED: 'DECLINED',
  CANCELLED: 'CANCELLED',
  REFUNDED: 'REFUNDED',
} as const;

export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

export type PaymentOutcome = 'APPROVED' | 'DECLINED';

export interface Payment {
  id: number;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  /** What the customer uses to pay: the Pix code or the boleto line. */
  code: string | null;
  createdAt: Date;
}

/**
 * Status of a payment after the gateway answers. Money that arrives for an
 * order that cannot be paid anymore, or for a replaced payment, is refunded.
 */
export const settle = (
  order: OrderStatus,
  payment: PaymentStatus,
  outcome: PaymentOutcome,
): PaymentStatus => {
  const open = payment === PaymentStatus.PENDING;
  if (outcome === PaymentStatus.DECLINED) return open ? outcome : payment;
  if (open && order === OrderStatus.PENDING) return PaymentStatus.APPROVED;
  return open || payment === PaymentStatus.CANCELLED
    ? PaymentStatus.REFUNDED
    : payment;
};
