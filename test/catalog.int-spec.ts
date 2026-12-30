import { ChildProcess, spawn } from 'node:child_process';
import { once } from 'node:events';
import { AddressInfo, createServer } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';
import request from 'supertest';
import { PrismaService } from '../src/infra/db/prisma/prisma-service';
import type { Cart } from '../src/modules/cart/domain/cart';
import type { Order } from '../src/modules/orders/domain/order';
import type {
  CategorySummary,
  Product,
  ProductPage,
} from '../src/modules/products/domain/product';

const prisma = new PrismaService();

let server: ChildProcess;
let baseUrl: string;
let serverLog = '';

const http = () => request(baseUrl);

const freePort = async () => {
  const probe = createServer().listen(0);
  await once(probe, 'listening');
  const { port } = probe.address() as AddressInfo;
  probe.close();
  return port;
};

const startServer = async () => {
  const port = await freePort();
  baseUrl = `http://127.0.0.1:${port}`;
  server = spawn(
    process.execPath,
    ['-r', 'ts-node/register/transpile-only', 'src/main.ts'],
    {
      env: {
        ...process.env,
        NODE_ENV: 'test',
        PORT: String(port),
        TRUST_PROXY: '0',
        JWT_SECRET: 'integration-test-secret-with-32-characters',
      },
    },
  );
  for (const stream of [server.stdout, server.stderr]) {
    stream?.on('data', (chunk: Buffer) => (serverLog += chunk.toString()));
  }

  for (let attempt = 0; attempt < 300 && server.exitCode === null; attempt++) {
    const ready = await fetch(`${baseUrl}/products/categories`).then(
      ({ ok }) => ok,
      () => false,
    );
    if (ready) return;
    await sleep(100);
  }
  throw new Error(`The application did not start:\n${serverLog}`);
};

const assertTestDatabase = async () => {
  const [{ name }] = await prisma.$queryRaw<{ name: string }[]>`
    SELECT current_database() AS name`;
  if (!name.endsWith('_test')) {
    throw new Error(
      'Refusing to erase a database that does not end with _test',
    );
  }
};

const createProduct = (data: Partial<Omit<Product, 'id' | 'images'>> = {}) =>
  prisma.product.create({
    data: {
      name: 'Product',
      description: 'A generic product',
      price: 10,
      stock: 5,
      category: 'Geral',
      status: true,
      ...data,
    },
  });

const getPage = async (query: Record<string, string> = {}) => {
  const response = await http().get('/products').query(query).expect(200);
  return response.body as ProductPage;
};

const getCategories = async (query: Record<string, string> = {}) => {
  const response = await http()
    .get('/products/categories')
    .query(query)
    .expect(200);
  return response.body as CategorySummary[];
};

const namesOf = async (query: Record<string, string>) =>
  (await getPage(query)).items.map(({ name }) => name);

const sortedNamesOf = async (query: Record<string, string>) =>
  (await namesOf(query)).sort();

describe('Catalog and store over HTTP', () => {
  beforeAll(async () => {
    await prisma.$connect();
    await assertTestDatabase();
    await startServer();
  }, 60_000);

  beforeEach(async () => {
    await assertTestDatabase();
    await prisma.$executeRaw`
      TRUNCATE "Payment", "OrderItem", "Order", "CartItem", "ProductImage", "Product",
        "Account", "RevokedToken"
      RESTART IDENTITY`;
  });

  afterAll(async () => {
    if (server && server.exitCode === null) {
      server.kill();
      await once(server, 'exit');
    }
    await prisma.$disconnect();
  });

  describe('listing products', () => {
    test('CT-01 Should answer the page envelope without internal fields', async () => {
      const { id } = await createProduct({ price: 19.9 });

      const page = await getPage();
      const one = await http().get(`/products/${id}`).expect(200);

      expect(Object.keys(page).sort()).toEqual([
        'items',
        'limit',
        'page',
        'total',
      ]);
      expect(page).toMatchObject({ total: 1, page: 1, limit: 20 });
      expect(page.items[0]).toMatchObject({
        id,
        name: 'Product',
        description: 'A generic product',
        price: 19.9,
        stock: 5,
        category: 'Geral',
        status: true,
        images: [],
      });
      expect(page.items[0]).not.toHaveProperty('searchText');
      expect(one.body).not.toHaveProperty('searchText');
    });

    test('CT-02 Should hide inactive products from the public routes', async () => {
      await createProduct({ name: 'Visible' });
      const hidden = await createProduct({ name: 'Hidden', status: false });

      const page = await getPage();

      expect(page.total).toBe(1);
      expect(page.items.map(({ name }) => name)).toEqual(['Visible']);
      expect(await namesOf({ search: 'hidden' })).toEqual([]);
      await http().get(`/products/${hidden.id}`).expect(404);
    });

    test.each(['newest', 'price_asc', 'price_desc', 'name_asc', undefined])(
      'CT-03 Should paginate without repeating items when sort is %s',
      async (sort) => {
        const createdAt = new Date('2026-01-01T00:00:00Z');
        await prisma.product.createMany({
          data: Array.from({ length: 7 }, () => ({
            name: 'Same',
            description: 'Identical twin',
            price: 10,
            stock: 1,
            category: 'Geral',
            status: true,
            createdAt,
          })),
        });

        const pages: ProductPage[] = [];
        for (const page of ['1', '2', '3', '4']) {
          pages.push(
            await getPage({ page, limit: '3', ...(sort && { sort }) }),
          );
        }
        const ids = pages.flatMap(({ items }) => items.map(({ id }) => id));

        expect(pages.map(({ items }) => items.length)).toEqual([3, 3, 1, 0]);
        expect(pages.map(({ total }) => total)).toEqual([7, 7, 7, 7]);
        expect(new Set(ids).size).toBe(7);
      },
    );
  });

  describe('searching', () => {
    beforeEach(async () => {
      await createProduct({
        name: 'Tênis Corrida',
        category: 'Calçados',
        description: 'Amortecimento leve para maratona',
      });
      await createProduct({
        name: 'Sandália',
        category: 'Calçados',
        description: 'Leve para o verão',
      });
      await createProduct({
        name: 'Camisa 100% algodão',
        category: 'Roupas',
        description: 'Modelo basic_fit',
      });
      await createProduct({
        name: 'Camisa 100 cores',
        category: 'Roupas',
        description: 'Modelo basicXfit',
      });
    });

    test.each([
      'maratona calcados tenis',
      'CALÇADOS   Amortecimento   TÊNIS',
      'corr amorte calç',
    ])(
      'CT-04 Should match words of category, name and description in "%s"',
      async (search) => {
        expect(await namesOf({ search })).toEqual(['Tênis Corrida']);
      },
    );

    test('CT-05 Should require every word to match', async () => {
      expect(await namesOf({ search: 'tenis verao' })).toEqual([]);
      expect(await sortedNamesOf({ search: 'leve calcados' })).toEqual([
        'Sandália',
        'Tênis Corrida',
      ]);
    });

    test.each([
      { search: '%', expected: ['Camisa 100% algodão'] },
      { search: '100%', expected: ['Camisa 100% algodão'] },
      { search: '_', expected: ['Camisa 100% algodão'] },
      { search: 'basic_fit', expected: ['Camisa 100% algodão'] },
      { search: '\\', expected: [] },
    ])(
      'CT-06 Should treat "$search" literally',
      async ({ search, expected }) => {
        expect(await namesOf({ search })).toEqual(expected);
      },
    );
  });

  describe('filtering', () => {
    beforeEach(async () => {
      await createProduct({ name: 'P1', price: 9.99, category: 'A' });
      await createProduct({ name: 'P2', price: 10, category: 'A', stock: 0 });
      await createProduct({ name: 'P3', price: 10.01, category: 'B' });
      await createProduct({ name: 'P4', price: 20.5, category: 'A' });
      await createProduct({ name: 'P5', price: 20.51, category: 'B' });
    });

    test.each<{ query: Record<string, string>; expected: string[] }>([
      { query: { minPrice: '10' }, expected: ['P2', 'P3', 'P4', 'P5'] },
      { query: { maxPrice: '10.01' }, expected: ['P1', 'P2', 'P3'] },
      {
        query: { minPrice: '10.01', maxPrice: '20.50' },
        expected: ['P3', 'P4'],
      },
      { query: { minPrice: '20.51', maxPrice: '20.51' }, expected: ['P5'] },
      { query: { minPrice: '30', maxPrice: '10' }, expected: [] },
      { query: { inStock: 'true' }, expected: ['P1', 'P3', 'P4', 'P5'] },
      {
        query: { inStock: 'false' },
        expected: ['P1', 'P2', 'P3', 'P4', 'P5'],
      },
      {
        query: {
          category: 'A',
          minPrice: '10',
          maxPrice: '20.50',
          inStock: 'true',
        },
        expected: ['P4'],
      },
    ])('CT-07 Should apply the filters $query', async ({ query, expected }) => {
      const page = await getPage(query);

      expect(page.items.map(({ name }) => name)).toEqual(expected);
      expect(page.total).toBe(expected.length);
    });

    test.each([
      'minPrice=abc',
      'minPrice=-1',
      'minPrice=10.999',
      'minPrice=10,50',
      'minPrice=',
      'maxPrice=1e3',
      'maxPrice=100000000',
      'inStock=yes',
      'search=%20%20',
      'search=%00',
      `search=${'a'.repeat(101)}`,
      'minPrice=1&minPrice=2',
    ])('CT-08 Should answer 400 to %s on both routes', async (query) => {
      await http().get(`/products?${query}`).expect(400);
      await http().get(`/products/categories?${query}`).expect(400);
    });

    test.each(['page=0', 'page=-1', 'limit=101', 'limit=abc', 'sort=random'])(
      'CT-08 Should answer 400 to %s on the listing',
      async (query) => {
        await http().get(`/products?${query}`).expect(400);
      },
    );
  });

  describe('sorting by name', () => {
    test('CT-09 Should ignore accents and letter case', async () => {
      for (const name of ['Zebra', 'Água', 'abacate']) {
        await createProduct({ name });
      }

      expect(await namesOf({ sort: 'name_asc' })).toEqual([
        'abacate',
        'Água',
        'Zebra',
      ]);
    });

    test('CT-10 Should put a name before the longer names that start with it', async () => {
      await createProduct({
        name: 'Camisa Azul',
        category: 'Aaa',
        description: 'Aaaaaaaaaa',
      });
      await createProduct({
        name: 'Camisa',
        category: 'Zzz',
        description: 'Zzzzzzzzzz',
      });

      expect(await namesOf({ sort: 'name_asc' })).toEqual([
        'Camisa',
        'Camisa Azul',
      ]);
    });
  });

  describe('listing categories', () => {
    beforeEach(async () => {
      await createProduct({ name: 'Mesa', category: 'Móveis', price: 300 });
      await createProduct({
        name: 'Cadeira',
        category: 'Móveis',
        price: 99.9,
        stock: 0,
      });
      await createProduct({ name: 'Água', category: 'Águas', price: 2.5 });
      await createProduct({ name: 'Bola', category: 'Esporte', price: 50 });
      await createProduct({
        name: 'Rede',
        category: 'Esporte',
        price: 1,
        status: false,
      });
      await createProduct({
        name: 'Fantasma',
        category: 'Oculta',
        status: false,
      });
    });

    test('CT-11 Should be public and list only categories of active products', async () => {
      const response = await http().get('/products/categories').expect(200);

      expect(response.body).toEqual([
        { name: 'Águas', total: 1, minPrice: 2.5 },
        { name: 'Esporte', total: 1, minPrice: 50 },
        { name: 'Móveis', total: 2, minPrice: 99.9 },
      ]);
    });

    test('CT-12 Should apply the filters to the counts and minimum prices', async () => {
      expect(await getCategories({ inStock: 'true' })).toEqual([
        { name: 'Águas', total: 1, minPrice: 2.5 },
        { name: 'Esporte', total: 1, minPrice: 50 },
        { name: 'Móveis', total: 1, minPrice: 300 },
      ]);
      expect(
        await getCategories({ minPrice: '50', maxPrice: '99.90' }),
      ).toEqual([
        { name: 'Esporte', total: 1, minPrice: 50 },
        { name: 'Móveis', total: 1, minPrice: 99.9 },
      ]);
      expect(await getCategories({ search: 'moveis cadeira' })).toEqual([
        { name: 'Móveis', total: 1, minPrice: 99.9 },
      ]);
      expect(await getCategories({ search: 'inexistente' })).toEqual([]);
    });

    test.each<Record<string, string>>([
      {},
      { inStock: 'true' },
      { minPrice: '2.50' },
      { maxPrice: '99.90' },
      { search: 'a' },
      { search: 'a', inStock: 'true', minPrice: '3', maxPrice: '300' },
    ])(
      'CT-13 Should agree with the product listing for %j',
      async (filters) => {
        const categories = await getCategories(filters);
        const { total } = await getPage(filters);

        expect(categories.reduce((sum, item) => sum + item.total, 0)).toBe(
          total,
        );
        for (const category of categories) {
          const page = await getPage({
            ...filters,
            category: category.name,
            sort: 'price_asc',
          });
          expect(page.total).toBe(category.total);
          expect(page.items[0].price).toBe(category.minPrice);
        }
      },
    );
  });

  describe('shopping flow', () => {
    const signUp = (email: string) =>
      http()
        .post('/auth/signup')
        .send({ name: 'Buyer', email, password: 'secret123' });

    const signIn = async (email: string) => {
      await signUp(email).expect(201);
      const response = await http()
        .post('/auth/login')
        .send({ email, password: 'secret123' })
        .expect(200);
      const { accessToken } = response.body as { accessToken: string };
      return { Authorization: `Bearer ${accessToken}` };
    };

    const stockOf = async (id: number) =>
      (await prisma.product.findUniqueOrThrow({ where: { id } })).stock;

    test('CT-14 Should buy, read and cancel an order returning the stock', async () => {
      const product = await createProduct({ price: 19.9, stock: 5 });
      const auth = await signIn('flow@example.com');

      await http()
        .put(`/cart/items/${product.id}`)
        .set(auth)
        .send({ quantity: 3 })
        .expect(200);
      const cart = (await http().get('/cart').set(auth).expect(200))
        .body as Cart;

      expect(cart).toMatchObject({
        total: 59.7,
        items: [
          {
            productId: product.id,
            quantity: 3,
            subtotal: 59.7,
            available: true,
          },
        ],
      });

      const placed = (await http().post('/orders').set(auth).expect(201))
        .body as Order;

      expect(await stockOf(product.id)).toBe(2);
      expect((await http().get('/cart').set(auth).expect(200)).body).toEqual({
        items: [],
        total: 0,
      });
      const found = await http()
        .get(`/orders/${placed.id}`)
        .set(auth)
        .expect(200);
      expect(found.body).toEqual(placed);
      expect(found.body).toMatchObject({ status: 'PENDING', total: 59.7 });

      const cancelled = await http()
        .post(`/orders/${placed.id}/cancel`)
        .set(auth)
        .expect(200);

      expect(cancelled.body).toMatchObject({ status: 'CANCELLED' });
      expect(await stockOf(product.id)).toBe(5);
      await http().post(`/orders/${placed.id}/cancel`).set(auth).expect(409);
      expect(await stockOf(product.id)).toBe(5);
    });

    test('CT-15 Should answer 401 on the cart and orders without a valid token', async () => {
      const { id } = await createProduct();

      await http().get('/cart').expect(401);
      await http().put(`/cart/items/${id}`).send({ quantity: 1 }).expect(401);
      await http().delete(`/cart/items/${id}`).expect(401);
      await http().post('/orders').expect(401);
      await http().get('/orders/1').expect(401);
      await http()
        .get('/cart')
        .set('Authorization', 'Bearer invalid')
        .expect(401);
    });

    test('CT-16 Should hide an order from another account', async () => {
      const product = await createProduct();
      const owner = await signIn('owner@example.com');
      const intruder = await signIn('intruder@example.com');
      await http()
        .put(`/cart/items/${product.id}`)
        .set(owner)
        .send({ quantity: 1 })
        .expect(200);
      const order = (await http().post('/orders').set(owner).expect(201))
        .body as Order;

      await http().get(`/orders/${order.id}`).set(intruder).expect(404);
      await http().post(`/orders/${order.id}/cancel`).set(intruder).expect(404);
      expect(await stockOf(product.id)).toBe(4);
    });

    test('CT-17 Should answer 409 to a repeated signup whatever the letter case', async () => {
      await signUp('repeat@example.com').expect(201);

      await signUp('repeat@example.com').expect(409);
      await signUp('REPEAT@example.com').expect(409);
      expect(await prisma.account.count()).toBe(1);
    });

    test('CT-18 Should close only the session that signs out', async () => {
      const phone = await signIn('sessions@example.com');
      const login = await http()
        .post('/auth/login')
        .send({ email: 'sessions@example.com', password: 'secret123' })
        .expect(200);
      const { accessToken } = login.body as { accessToken: string };
      const laptop = { Authorization: `Bearer ${accessToken}` };
      await prisma.revokedToken.create({
        data: { id: 'expired', expiresAt: new Date(Date.now() - 1000) },
      });

      await http().post('/auth/logout').set(phone).expect(204);

      await http().get('/cart').set(phone).expect(401);
      await http().post('/auth/logout').set(phone).expect(401);
      await http().get('/cart').set(laptop).expect(200);
      const stored = await prisma.revokedToken.findMany();
      expect(stored).toHaveLength(1);
      expect(stored[0].id).not.toBe('expired');
    });
  });
});
