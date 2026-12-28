import { buildCart, CartLine } from './cart';

const line = (overrides: Partial<CartLine> = {}): CartLine => ({
  productId: 1,
  name: 'any_name',
  price: 10,
  stock: 5,
  active: true,
  quantity: 2,
  image: null,
  ...overrides,
});

describe('buildCart', () => {
  it('returns an empty cart', () => {
    expect(buildCart([])).toEqual({ items: [], total: 0 });
  });

  it('adds the subtotals without rounding errors', () => {
    const cart = buildCart([
      line({ price: 0.1, quantity: 1 }),
      line({ productId: 2, price: 0.2, quantity: 1 }),
      line({ productId: 3, price: 19.99, quantity: 3 }),
    ]);

    expect(cart.items.map(({ subtotal }) => subtotal)).toEqual([
      0.1, 0.2, 59.97,
    ]);
    expect(cart.total).toBe(60.27);
  });

  it('keeps the cents of the largest price and quantity', () => {
    expect(buildCart([line({ price: 99999999.99, quantity: 999 })]).total).toBe(
      99899999990.01,
    );
  });

  it.each([
    ['enough stock', { stock: 2 }, true],
    ['not enough stock', { stock: 1 }, false],
    ['an inactive product', { active: false }, false],
  ])('flags the availability with %s', (_, overrides, available) => {
    expect(buildCart([line(overrides)]).items[0].available).toBe(available);
  });

  it('keeps the image of each product', () => {
    const image = { id: 1, thumb: '/images/a-400.webp', full: '/images/a' };

    expect(buildCart([line({ image })]).items[0].image).toEqual(image);
  });

  it('exposes only the public fields', () => {
    expect(buildCart([line()]).items[0]).toEqual({
      productId: 1,
      name: 'any_name',
      price: 10,
      stock: 5,
      quantity: 2,
      subtotal: 20,
      available: true,
      image: null,
    });
  });
});
