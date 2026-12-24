import { INestApplication, Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';
import { AddProductToken } from '../../../domain/usecases/product/add-product/add-product';
import { DeleteProductToken } from '../../../domain/usecases/product/delete-product/delete-product';
import { LoadAllProductToken } from '../../../domain/usecases/product/load-all-product/load-all-product';
import { LoadOneProductToken } from '../../../domain/usecases/product/load-one-product/load-one-product';
import { UpdateProductToken } from '../../../domain/usecases/product/update-product/update-product';
import { InvalidPriceError, NotFoundError } from '../../../shared/errors';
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

const invalidIdBody = {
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
  let app: INestApplication<Server>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [
        ...exceptionFilterProviders,
        { provide: AddProductToken, useValue: { add } },
        { provide: LoadAllProductToken, useValue: { load } },
        { provide: LoadOneProductToken, useValue: { loadOne } },
        { provide: UpdateProductToken, useValue: { update } },
        { provide: DeleteProductToken, useValue: { delete: remove } },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  beforeEach(() => {
    add.mockReset().mockResolvedValue(product);
    load.mockReset().mockResolvedValue([product]);
    loadOne.mockReset().mockResolvedValue(product);
    update.mockReset().mockResolvedValue(product);
    remove.mockReset().mockResolvedValue(undefined);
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
    it('lists the products', async () => {
      await request(app.getHttpServer())
        .get('/products')
        .expect(200, [product]);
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

      expect(update).toHaveBeenCalledWith(1, { price: 20 });
    });

    it('rejects an empty body', async () => {
      await request(app.getHttpServer())
        .put('/products/1')
        .send({})
        .expect(400, {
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
