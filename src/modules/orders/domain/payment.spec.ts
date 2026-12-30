import { settle } from './payment';

describe('settle', () => {
  it.each([
    ['PENDING', 'PENDING', 'APPROVED', 'APPROVED'],
    ['PENDING', 'PENDING', 'DECLINED', 'DECLINED'],
    ['CANCELLED', 'PENDING', 'APPROVED', 'REFUNDED'],
    ['PENDING', 'CANCELLED', 'APPROVED', 'REFUNDED'],
    ['PAID', 'CANCELLED', 'APPROVED', 'REFUNDED'],
    ['CANCELLED', 'CANCELLED', 'DECLINED', 'CANCELLED'],
    ['PAID', 'APPROVED', 'APPROVED', 'APPROVED'],
    ['PAID', 'APPROVED', 'DECLINED', 'APPROVED'],
    ['PENDING', 'DECLINED', 'APPROVED', 'DECLINED'],
    ['CANCELLED', 'REFUNDED', 'APPROVED', 'REFUNDED'],
  ] as const)(
    'order %s with payment %s and outcome %s becomes %s',
    (order, payment, outcome, expected) => {
      expect(settle(order, payment, outcome)).toBe(expected);
    },
  );
});
