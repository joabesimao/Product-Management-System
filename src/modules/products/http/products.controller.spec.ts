import { INestApplication, Logger } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';
import { DbAddProduct } from '../application/db-add-product';
import { DbDeleteProduct } from '../application/db-delete-product';
import { DbLoadAllProduct } from '../application/db-load-all-product';
import { DbLoadCategories } from '../application/db-load-categories';
import { DbLoadOneProduct } from '../application/db-load-one-product';
import { DbUpdateProduct } from '../application/db-update-product';
import { Role } from '../../../shared/constants/role';
import { Public } from '../../../shared/decorators/public.decorator';
import { Roles } from '../../../shared/decorators/roles.decorator';
import {
  InvalidPriceError,
  NotFoundError,
  StockChangedError,
} from '../../../shared/errors';
import { exceptionFilterProviders } from '../../../shared/filters';
import { ProductsController } from './products.controller';

const input = {
  name: 'Keyboard',
  description: 'A mechanical keyboard',
  price: 100,
  stock: 5,
  category: 'peripherals',
  status: true,
};
const product = { id: 1, ...input };
const productPage = { items: [product], total: 1, page: 1, limit: 20 };
const categories = [{ name: 'peripherals', total: 1, minPrice: 100 }];

const invalidIdBody = {
  statusCode: 400,
  error: 'ValidationError',
  message: 'Validation failed',
  errors: ['id: must be a positive integer'],
};
const notFoundBody = {
  statusCode: 404,
  error: 'NotFoundError',
  message: 'Product not found',
};

describe('ProductsController', () => {
  const add = jest.fn();
  const load = jest.fn();
  const loadOne = jest.fn();
  const update = jest.fn();
  const remove = jest.fn();
  const loadCategories = jest.fn();
  let app: INestApplication<Server>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [
        ...exceptionFilterProviders,
        { provide: DbAddProduct, useValue: { add } },
        { provide: DbLoadAllProduct, useValue: { load } },
        { provide: DbLoadOneProduct, useValue: { loadOne } },
        { provide: DbUpdateProduct, useValue: { update } },
        { provide: DbDeleteProduct, useValue: { delete: remove } },
        { provide: DbLoadCategories, useValue: { load: loadCategories } },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  beforeEach(() => {
    add.mockReset().mockResolvedValue(product);
    load.mockReset().mockResolvedValue(productPage);
    loadOne.mockReset().mockResolvedValue(product);
    update.mockReset().mockResolvedValue(product);
    remove.mockReset().mockResolvedValue(undefined);
    loadCategories.mockReset().mockResolvedValue(categories);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /products', () => {
    it('creates a product without unknown fields', async () => {
      await request(app.getHttpServer())
        .post('/products')
        .send({ ...input, id: 99 })
        .expect(201, product);

      expect(add).toHaveBeenCalledWith(input);
    });

    it('rejects an invalid body', async () => {
      await request(app.getHttpServer())
        .post('/products')
        .send({ ...input, price: 0 })
        .expect(400, {
          statusCode: 400,
          error: 'ValidationError',
          message: 'Validation failed',
          errors: ['price: Too small: expected number to be >0'],
        });

      expect(add).not.toHaveBeenCalled();
    });

    it('responds 400 for a domain error', async () => {
      add.mockRejectedValue(new InvalidPriceError());

      await request(app.getHttpServer())
        .post('/products')
        .send(input)
        .expect(400, {
          statusCode: 400,
          error: 'InvalidPriceError',
          message: 'Price must be greater than zero',
        });
    });
  });

  describe('GET /products', () => {
    it('lists the first page by default', async () => {
      await request(app.getHttpServer())
        .get('/products')
        .expect(200, productPage);

      expect(load).toHaveBeenCalledWith({ page: 1, limit: 20 });
    });

    it('passes the requested page and limit as numbers', async () => {
      await request(app.getHttpServer())
        .get('/products?page=3&limit=50')
        .expect(200);

      expect(load).toHaveBeenCalledWith({ page: 3, limit: 50 });
    });

    it('passes the filters and the sort', async () => {
      await request(app.getHttpServer())
        .get(
          '/products?category=peripherals&search=key%20board&sort=price_desc',
        )
        .expect(200);

      expect(load).toHaveBeenCalledWith({
        page: 1,
        limit: 20,
        category: 'peripherals',
        search: 'key board',
        sort: 'price_desc',
      });
    });

    it('ignores an attempt to include inactive products', async () => {
      await request(app.getHttpServer())
        .get('/products?includeInactive=true')
        .expect(200);

      expect(load).toHaveBeenCalledWith({ page: 1, limit: 20 });
    });

    it('rejects an unknown sort', async () => {
      await request(app.getHttpServer()).get('/products?sort=name').expect(400);

      expect(load).not.toHaveBeenCalled();
    });

    it('rejects an invalid pagination', async () => {
      await request(app.getHttpServer())
        .get('/products?page=0&limit=101')
        .expect(400, {
          statusCode: 400,
          error: 'ValidationError',
          message: 'Validation failed',
          errors: [
            'page: must be a positive integer',
            'limit: Too big: expected number to be <=100',
          ],
        });

      expect(load).not.toHaveBeenCalled();
    });
  });

  describe('GET /products/categories', () => {
    it('lists the categories instead of matching the id route', async () => {
      await request(app.getHttpServer())
        .get('/products/categories')
        .expect(200, categories);

      expect(loadCategories).toHaveBeenCalledWith({});
      expect(loadOne).not.toHaveBeenCalled();
    });

    it('passes the filters without including inactive products', async () => {
      await request(app.getHttpServer())
        .get(
          '/products/categories?search=key&minPrice=1.5&maxPrice=200&inStock=true&includeInactive=true',
        )
        .expect(200);

      expect(loadCategories).toHaveBeenCalledWith({
        search: 'key',
        minPrice: 1.5,
        maxPrice: 200,
        inStock: true,
      });
    });

    it('rejects an invalid filter', async () => {
      await request(app.getHttpServer())
        .get('/products/categories?inStock=yes')
        .expect(400);

      expect(loadCategories).not.toHaveBeenCalled();
    });
  });

  describe('GET /products/:id', () => {
    it('returns the product', async () => {
      await request(app.getHttpServer())
        .get('/products/1')
        .expect(200, product);

      expect(loadOne).toHaveBeenCalledWith(1);
    });

    it('responds 404 when the product does not exist', async () => {
      loadOne.mockRejectedValue(new NotFoundError('Product'));

      await request(app.getHttpServer())
        .get('/products/1')
        .expect(404, notFoundBody);
    });
  });

  describe('PUT /products/:id', () => {
    it('updates only the provided fields', async () => {
      await request(app.getHttpServer())
        .put('/products/1')
        .send({ price: 20, id: 99 })
        .expect(200, product);

      expect(update).toHaveBeenCalledWith(1, { price: 20 }, undefined);
    });

    it('responds 409 when the stock is not the expected one', async () => {
      update.mockRejectedValue(new StockChangedError());

      await request(app.getHttpServer())
        .put('/products/1')
        .send({ stock: 15, expectedStock: 10 })
        .expect(409, {
          statusCode: 409,
          error: 'StockChangedError',
          message: 'The stock changed since it was read',
        });

      expect(update).toHaveBeenCalledWith(1, { stock: 15 }, 10);
    });

    it('rejects an empty body', async () => {
      await request(app.getHttpServer())
        .put('/products/1')
        .send({})
        .expect(400, {
          statusCode: 400,
          error: 'ValidationError',
          message: 'Validation failed',
          errors: ['body: At least one field must be provided'],
        });

      expect(update).not.toHaveBeenCalled();
    });

    it('responds 404 when the product does not exist', async () => {
      update.mockRejectedValue(new NotFoundError('Product'));

      await request(app.getHttpServer())
        .put('/products/1')
        .send({ price: 20 })
        .expect(404, notFoundBody);
    });
  });

  describe('DELETE /products/:id', () => {
    it('responds 204 without a body', async () => {
      const response = await request(app.getHttpServer())
        .delete('/products/1')
        .expect(204);

      expect(response.text).toBe('');
      expect(remove).toHaveBeenCalledWith(1);
    });

    it('responds 404 when the product does not exist', async () => {
      remove.mockRejectedValue(new NotFoundError('Product'));

      await request(app.getHttpServer())
        .delete('/products/1')
        .expect(404, notFoundBody);
    });
  });

  it.each(['get', 'put', 'delete'] as const)(
    'rejects an invalid id on %s',
    async (method) => {
      await request(app.getHttpServer())
        [method]('/products/abc')
        .send(method === 'put' ? { price: 20 } : undefined)
        .expect(400, invalidIdBody);

      expect(loadOne).not.toHaveBeenCalled();
      expect(update).not.toHaveBeenCalled();
      expect(remove).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['post', '/products', add, input],
    ['get', '/products', load, undefined],
    ['get', '/products/categories', loadCategories, undefined],
    ['get', '/products/1', loadOne, undefined],
    ['put', '/products/1', update, { price: 20 }],
    ['delete', '/products/1', remove, undefined],
  ] as const)(
    'responds a generic 500 when %s %s fails',
    async (method, path, useCase, body) => {
      const logError = jest
        .spyOn(Logger.prototype, 'error')
        .mockImplementation();
      useCase.mockRejectedValue(new Error('connection refused'));

      await request(app.getHttpServer())[method](path).send(body).expect(500, {
        statusCode: 500,
        error: 'ServerError',
        message: 'Internal server error',
      });

      expect(logError).toHaveBeenCalledTimes(1);
      expect(logError).toHaveBeenCalledWith(
        'connection refused',
        expect.any(String),
      );
    },
  );
});

describe('ProductsController access', () => {
  it.each([
    ['findAll', true, undefined],
    ['findCategories', true, undefined],
    ['findOne', true, undefined],
    ['create', undefined, [Role.ADMIN]],
    ['update', undefined, [Role.ADMIN]],
    ['remove', undefined, [Role.ADMIN]],
  ] as const)('%s has public %s and roles %j', (method, isPublic, roles) => {
    const handler = Object.getOwnPropertyDescriptor(
      ProductsController.prototype,
      method,
    )?.value as () => unknown;

    const reflector = new Reflector();

    expect(reflector.get(Public, handler)).toBe(isPublic);
    expect(reflector.get(Roles, handler)).toEqual(roles);
  });
});
