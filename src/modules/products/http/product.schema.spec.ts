import { createProductSchema, updateProductSchema } from './product.schema';

const validProduct = {
  name: 'Coffee',
  description: 'Arabica beans, 1kg',
  price: 49.9,
  stock: 10,
  category: 'Food',
  status: true,
};

describe('createProductSchema', () => {
  it('accepts a valid product', () => {
    expect(createProductSchema.safeParse(validProduct).success).toBe(true);
  });

  it('rejects a non-positive price', () => {
    expect(
      createProductSchema.safeParse({ ...validProduct, price: 0 }).success,
    ).toBe(false);
  });

  it('rejects a fractional stock', () => {
    expect(
      createProductSchema.safeParse({ ...validProduct, stock: 1.5 }).success,
    ).toBe(false);
  });

  it('accepts the largest stock the database can store', () => {
    expect(
      createProductSchema.safeParse({ ...validProduct, stock: 2147483647 })
        .success,
    ).toBe(true);
  });

  it('rejects a stock above the database limit', () => {
    expect(
      createProductSchema.safeParse({ ...validProduct, stock: 2147483648 })
        .success,
    ).toBe(false);
  });
});

describe('updateProductSchema', () => {
  it('accepts a single field', () => {
    expect(updateProductSchema.safeParse({ stock: 0 }).success).toBe(true);
  });

  it('rejects an empty body', () => {
    expect(updateProductSchema.safeParse({}).success).toBe(false);
  });

  it('rejects a body with only unknown fields', () => {
    expect(updateProductSchema.safeParse({ foo: 1 }).success).toBe(false);
  });

  it('rejects null values', () => {
    expect(updateProductSchema.safeParse({ name: null }).success).toBe(false);
  });

  it('applies the create rules to the provided fields', () => {
    expect(updateProductSchema.safeParse({ price: -5 }).success).toBe(false);
  });

  it('rejects a stock above the database limit', () => {
    expect(updateProductSchema.safeParse({ stock: 2147483648 }).success).toBe(
      false,
    );
  });
});
