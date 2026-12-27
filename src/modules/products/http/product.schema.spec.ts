import {
  createProductSchema,
  listProductsSchema,
  updateProductSchema,
} from './product.schema';

const validProduct = {
  name: 'Coffee',
  description: 'Arabica beans, 1kg',
  price: 49.9,
  stock: 10,
  category: 'Food',
  status: true,
};

describe('listProductsSchema', () => {
  it('uses the defaults when the query is empty', () => {
    expect(listProductsSchema.parse({})).toEqual({ page: 1, limit: 20 });
  });

  it('accepts the filters and trims the search', () => {
    expect(
      listProductsSchema.parse({
        category: 'Food',
        search: ' coffee ',
        sort: 'price_asc',
      }),
    ).toEqual({
      page: 1,
      limit: 20,
      category: 'Food',
      search: 'coffee',
      sort: 'price_asc',
    });
  });

  it('accepts the largest page', () => {
    expect(listProductsSchema.parse({ page: '2147483647' }).page).toBe(
      2147483647,
    );
  });

  it('accepts the largest limit', () => {
    expect(listProductsSchema.parse({ limit: '100' }).limit).toBe(100);
  });

  it.each([
    { limit: '101' },
    { limit: '0' },
    { page: '-1' },
    { page: '1.5' },
    { page: 'abc' },
    { page: '' },
    { page: ['1', '2'] },
    { page: '2147483648' },
    { category: '' },
    { category: 'a\0b' },
    { category: ['a', 'b'] },
    { search: '   ' },
    { search: 'a\0b' },
    { search: 'a'.repeat(101) },
    { sort: 'name' },
    { sort: '' },
  ])('rejects %j', (query) => {
    expect(listProductsSchema.safeParse(query).success).toBe(false);
  });
});

describe('createProductSchema', () => {
  it('accepts a valid product', () => {
    expect(createProductSchema.safeParse(validProduct).success).toBe(true);
  });

  it('rejects a non-positive price', () => {
    expect(
      createProductSchema.safeParse({ ...validProduct, price: 0 }).success,
    ).toBe(false);
  });

  it.each([0.01, 0.29, 1.1, 19.99, 1000000.07, 99999999.99])(
    'accepts the price %d',
    (price) => {
      expect(
        createProductSchema.safeParse({ ...validProduct, price }).success,
      ).toBe(true);
    },
  );

  it.each([0.001, 19.999, 0.1 + 0.2, 100000000])(
    'rejects the price %d',
    (price) => {
      expect(
        createProductSchema.safeParse({ ...validProduct, price }).success,
      ).toBe(false);
    },
  );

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

  it('rejects a price with more than 2 decimal places', () => {
    expect(updateProductSchema.safeParse({ price: 19.999 }).success).toBe(
      false,
    );
  });

  it('rejects a stock above the database limit', () => {
    expect(updateProductSchema.safeParse({ stock: 2147483648 }).success).toBe(
      false,
    );
  });
});
