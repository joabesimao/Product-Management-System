import { INestApplication } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';
import { DbLoadAllProduct } from '../application/db-load-all-product';
import { DbLoadOneProduct } from '../application/db-load-one-product';
import { Role } from '../../../shared/constants/role';
import { Public } from '../../../shared/decorators/public.decorator';
import { Roles } from '../../../shared/decorators/roles.decorator';
import { NotFoundError } from '../../../shared/errors';
import { exceptionFilterProviders } from '../../../shared/filters';
import { AdminProductsController } from './admin-products.controller';

const inactiveProduct = {
  id: 1,
  name: 'Keyboard',
  description: 'A mechanical keyboard',
  price: 100,
  stock: 5,
  category: 'peripherals',
  status: false,
  images: [],
};
const productPage = { items: [inactiveProduct], total: 1, page: 1, limit: 20 };

describe('AdminProductsController', () => {
  const load = jest.fn();
  const loadOne = jest.fn();
  let app: INestApplication<Server>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AdminProductsController],
      providers: [
        ...exceptionFilterProviders,
        { provide: DbLoadAllProduct, useValue: { load } },
        { provide: DbLoadOneProduct, useValue: { loadOne } },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  beforeEach(() => {
    load.mockReset().mockResolvedValue(productPage);
    loadOne.mockReset().mockResolvedValue(inactiveProduct);
  });

  afterAll(async () => {
    await app.close();
  });

  it('lists the products including the inactive ones', async () => {
    await request(app.getHttpServer())
      .get('/admin/products?limit=20&sort=newest')
      .expect(200, productPage);

    expect(load).toHaveBeenCalledWith({
      page: 1,
      limit: 20,
      sort: 'newest',
      includeInactive: true,
    });
  });

  it('rejects an invalid query', async () => {
    await request(app.getHttpServer())
      .get('/admin/products?limit=101')
      .expect(400);

    expect(load).not.toHaveBeenCalled();
  });

  it('returns an inactive product', async () => {
    await request(app.getHttpServer())
      .get('/admin/products/1')
      .expect(200, inactiveProduct);

    expect(loadOne).toHaveBeenCalledWith(1, { includeInactive: true });
  });

  it('rejects an invalid id', async () => {
    await request(app.getHttpServer()).get('/admin/products/abc').expect(400);

    expect(loadOne).not.toHaveBeenCalled();
  });

  it('responds 404 when the product does not exist', async () => {
    loadOne.mockRejectedValue(new NotFoundError('Product'));

    await request(app.getHttpServer()).get('/admin/products/1').expect(404, {
      statusCode: 404,
      error: 'NotFoundError',
      message: 'Product not found',
    });
  });

  it('is restricted to admins', () => {
    const reflector = new Reflector();

    expect(reflector.get(Roles, AdminProductsController)).toEqual([Role.ADMIN]);
    expect(reflector.get(Public, AdminProductsController)).toBeUndefined();
  });
});
