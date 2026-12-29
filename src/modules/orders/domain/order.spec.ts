import {
  EmptyCartError,
  PendingOrderLimitError,
  UnavailableItemsError,
} from '../../../shared/errors';
import { assertCanOrder, checkOut, MAX_PENDING_ORDERS } from './order';

const line = {
  productId: 1,
  name: 'any_name',
  price: 0.1,
  stock: 3,
  active: true,
  quantity: 3,
  image: null,
};

describe('assertCanOrder', () => {
  it('accepts an account below the limit', () => {
    expect(() => assertCanOrder(MAX_PENDING_ORDERS - 1)).not.toThrow();
  });

  it('rejects an account at the limit', () => {
    expect(() => assertCanOrder(MAX_PENDING_ORDERS)).toThrow(
      PendingOrderLimitError,
    );
  });
});

describe('checkOut', () => {
  it('returns the items and the total when everything is available', () => {
    const { items, total } = checkOut([
      line,
      { ...line, productId: 2, price: 0.2, quantity: 1 },
    ]);

    expect(items.map(({ productId }) => productId)).toEqual([1, 2]);
    expect(total).toBe(0.5);
  });

  it('rejects an empty cart', () => {
    expect(() => checkOut([])).toThrow(EmptyCartError);
  });

  it.each([
    ['without enough stock', { stock: 2 }],
    ['that became inactive', { active: false }],
  ])('rejects the whole cart for a product %s', (_, overrides) => {
    expect(() =>
      checkOut([line, { ...line, productId: 2, ...overrides }]),
    ).toThrow(UnavailableItemsError);
  });
});
