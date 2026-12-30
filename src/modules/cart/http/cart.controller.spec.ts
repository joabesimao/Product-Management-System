import { INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';
import { Role } from '../../../shared/constants/role';
import { InsufficientStockError, NotFoundError } from '../../../shared/errors';
import { exceptionFilterProviders } from '../../../shared/filters';
import { RevokedTokenRepository } from '../../auth/domain/revoked-token.repository';
import { JwtAuthGuard } from '../../auth/http/jwt-auth.guard';
import { DbLoadCart } from '../application/db-load-cart';
import { DbRemoveCartItem } from '../application/db-remove-cart-item';
import { DbSetCartItem } from '../application/db-set-cart-item';
import { CartController } from './cart.controller';

const cart = { items: [], total: 0 };

describe('CartController', () => {
  const load = jest.fn();
  const set = jest.fn();
  const remove = jest.fn();
  let app: INestApplication<Server>;
  let authorization: string;

  const send = (method: 'get' | 'put' | 'delete', path: string) =>
    request(app.getHttpServer())
      [method](path)
      .set('Authorization', authorization);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        JwtModule.register({
          secret: 'any_secret',
          signOptions: { expiresIn: '1h', jwtid: 'any_token_id' },
        }),
      ],
      controllers: [CartController],
      providers: [
        ...exceptionFilterProviders,
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        {
          provide: RevokedTokenRepository,
          useValue: { isRevoked: () => Promise.resolve(false) },
        },
        { provide: DbLoadCart, useValue: { load } },
        { provide: DbSetCartItem, useValue: { set } },
        { provide: DbRemoveCartItem, useValue: { remove } },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    const token = moduleRef
      .get(JwtService)
      .sign({ sub: 7, role: Role.CUSTOMER });
    authorization = `Bearer ${token}`;
  });

  beforeEach(() => {
    load.mockReset().mockResolvedValue(cart);
    set.mockReset().mockResolvedValue(cart);
    remove.mockReset().mockResolvedValue(undefined);
  });

  afterAll(() => app.close());

  it('returns the cart of the token account', async () => {
    await send('get', '/cart').expect(200, cart);

    expect(load).toHaveBeenCalledWith(7);
  });

  it('sets the quantity ignoring an account id in the body', async () => {
    await send('put', '/cart/items/2')
      .send({ quantity: 3, accountId: 99 })
      .expect(200, cart);

    expect(set).toHaveBeenCalledWith(7, 2, 3);
  });

  it.each([1, 999])('accepts the quantity %d', async (quantity) => {
    await send('put', '/cart/items/2').send({ quantity }).expect(200);

    expect(set).toHaveBeenCalledWith(7, 2, quantity);
  });

  it.each([0, -1, 1.5, 1000, '2', null, undefined])(
    'rejects the quantity %j',
    async (quantity) => {
      await send('put', '/cart/items/2').send({ quantity }).expect(400);

      expect(set).not.toHaveBeenCalled();
    },
  );

  it('responds 409 when there is not enough stock', async () => {
    set.mockRejectedValue(new InsufficientStockError());

    await send('put', '/cart/items/2').send({ quantity: 3 }).expect(409, {
      statusCode: 409,
      error: 'InsufficientStockError',
      message: 'Not enough stock',
    });
  });

  it('removes an item without a body', async () => {
    const response = await send('delete', '/cart/items/2').expect(204);

    expect(response.text).toBe('');
    expect(remove).toHaveBeenCalledWith(7, 2);
  });

  it('responds 404 when the item is not in the cart', async () => {
    remove.mockRejectedValue(new NotFoundError('Cart item'));

    await send('delete', '/cart/items/2').expect(404, {
      statusCode: 404,
      error: 'NotFoundError',
      message: 'Cart item not found',
    });
  });

  it.each(['put', 'delete'] as const)(
    'rejects an invalid product id on %s',
    async (method) => {
      await send(method, '/cart/items/abc').send({ quantity: 1 }).expect(400);
    },
  );

  it.each([
    ['get', '/cart'],
    ['put', '/cart/items/2'],
    ['delete', '/cart/items/2'],
  ] as const)('requires a token on %s %s', async (method, path) => {
    await request(app.getHttpServer())[method](path).expect(401);
  });
});
