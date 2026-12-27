import { INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';
import { Role } from '../../../shared/constants/role';
import { UnavailableItemsError } from '../../../shared/errors';
import { exceptionFilterProviders } from '../../../shared/filters';
import { JwtAuthGuard } from '../../auth/http/jwt-auth.guard';
import { DbPlaceOrder } from '../application/db-place-order';
import { OrderRepository } from '../domain/order.repository';
import { OrdersController } from './orders.controller';

const order = {
  id: 10,
  status: 'PENDING',
  items: [],
  total: 0,
  createdAt: '2026-12-27T12:00:00.000Z',
};

describe('OrdersController', () => {
  const createFromCart = jest.fn();
  let app: INestApplication<Server>;
  let authorization: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [JwtModule.register({ secret: 'any_secret' })],
      controllers: [OrdersController],
      providers: [
        ...exceptionFilterProviders,
        DbPlaceOrder,
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: OrderRepository, useValue: { createFromCart } },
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
    createFromCart.mockReset().mockResolvedValue(order);
  });

  afterAll(() => app.close());

  it('places the order of the token account and ignores the body', async () => {
    await request(app.getHttpServer())
      .post('/orders')
      .set('Authorization', authorization)
      .send({ accountId: 99, total: 0.01 })
      .expect(201, order);

    expect(createFromCart).toHaveBeenCalledTimes(1);
    expect(createFromCart).toHaveBeenCalledWith(7);
  });

  it('responds 409 when an item is unavailable', async () => {
    createFromCart.mockRejectedValue(new UnavailableItemsError());

    await request(app.getHttpServer())
      .post('/orders')
      .set('Authorization', authorization)
      .expect(409, {
        statusCode: 409,
        error: 'UnavailableItemsError',
        message: 'Some cart items are unavailable',
      });
  });

  it('requires a token', async () => {
    await request(app.getHttpServer()).post('/orders').expect(401);

    expect(createFromCart).not.toHaveBeenCalled();
  });
});
