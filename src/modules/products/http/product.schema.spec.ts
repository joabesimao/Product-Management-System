import {
  createProductSchema,
  listCategoriesSchema,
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

  it('accepts the sort by name', () => {
    expect(listProductsSchema.parse({ sort: 'name_asc' }).sort).toBe(
      'name_asc',
    );
  });

  it('converts the price range and the stock filter', () => {
    expect(
      listProductsSchema.parse({
        minPrice: '0',
        maxPrice: '99999999.99',
        inStock: 'true',
      }),
    ).toEqual({
      page: 1,
      limit: 20,
      minPrice: 0,
      maxPrice: 99999999.99,
      inStock: true,
    });
    expect(listProductsSchema.parse({ inStock: 'false' }).inStock).toBe(false);
  });

  it('accepts a minimum price above the maximum', () => {
    expect(
      listProductsSchema.safeParse({ minPrice: '10', maxPrice: '5' }).success,
    ).toBe(true);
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
    { minPrice: '' },
    { minPrice: '-1' },
    { minPrice: '1.999' },
    { minPrice: '1,5' },
    { minPrice: '1e3' },
    { minPrice: ['1', '2'] },
    { maxPrice: '100000000' },
    { maxPrice: 'abc' },
    { inStock: '1' },
    { inStock: '' },
  ])('rejects %j', (query) => {
    expect(listProductsSchema.safeParse(query).success).toBe(false);
  });
});

describe('listCategoriesSchema', () => {
  it('accepts an empty query', () => {
    expect(listCategoriesSchema.parse({})).toEqual({});
  });

  it('accepts the filters and ignores the other parameters', () => {
    expect(
      listCategoriesSchema.parse({
        search: ' coffee ',
        minPrice: '1.5',
        maxPrice: '10',
        inStock: 'false',
        category: 'Food',
        includeInactive: 'true',
        page: '2',
      }),
    ).toEqual({
      search: 'coffee',
      minPrice: 1.5,
      maxPrice: 10,
      inStock: false,
    });
  });

  it.each([
    { search: '   ' },
    { minPrice: '-1' },
    { maxPrice: '1.999' },
    { inStock: 'yes' },
  ])('rejects %j', (query) => {
    expect(listCategoriesSchema.safeParse(query).success).toBe(false);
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

  it.each(['name', 'description', 'category'])(
    'rejects a %s with a null character',
    (field) => {
      const input = { [field]: 'any text\0value' };

      expect(
        createProductSchema.safeParse({ ...validProduct, ...input }).success,
      ).toBe(false);
    },
  );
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

  it('accepts the expected stock only together with the stock', () => {
    const accepts = (input: object) =>
      updateProductSchema.safeParse(input).success;

    expect(accepts({ stock: 5, expectedStock: 3 })).toBe(true);
    expect(accepts({ expectedStock: 3 })).toBe(false);
    expect(accepts({ name: 'Coffee', expectedStock: 3 })).toBe(false);
    expect(accepts({ stock: 5, expectedStock: -1 })).toBe(false);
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

  it.each(['name', 'description', 'category'])(
    'rejects a %s with a null character',
    (field) => {
      const input = { [field]: 'any text\0value' };

      expect(updateProductSchema.safeParse(input).success).toBe(false);
    },
  );
});
