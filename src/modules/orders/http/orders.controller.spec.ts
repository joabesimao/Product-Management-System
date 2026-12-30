import { INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';
import { Role } from '../../../shared/constants/role';
import {
  InvalidOrderStatusError,
  UnavailableItemsError,
} from '../../../shared/errors';
import { exceptionFilterProviders } from '../../../shared/filters';
import { RevokedTokenRepository } from '../../auth/domain/revoked-token.repository';
import { JwtAuthGuard } from '../../auth/http/jwt-auth.guard';
import { RolesGuard } from '../../auth/http/roles.guard';
import { DbCancelOrder } from '../application/db-cancel-order';
import { DbChangeOrderStatus } from '../application/db-change-order-status';
import { DbLoadAccountOrders } from '../application/db-load-account-orders';
import { DbLoadOrders } from '../application/db-load-orders';
import { DbPlaceOrder } from '../application/db-place-order';
import { OrderRepository } from '../domain/order.repository';
import { AdminOrdersController } from './admin-orders.controller';
import { OrdersController } from './orders.controller';

const order = {
  id: 10,
  status: 'PENDING',
  items: [],
  total: 0,
  createdAt: '2026-12-27T12:00:00.000Z',
};

const customerOrder = {
  ...order,
  customer: { id: 7, name: 'any_name', email: 'any@mail.com' },
};
const notFound = {
  statusCode: 404,
  error: 'NotFoundError',
  message: 'Order not found',
};

describe('Orders controllers', () => {
  const createFromCart = jest.fn();
  const loadByAccount = jest.fn();
  const loadOneByAccount = jest.fn();
  const loadAll = jest.fn();
  const loadOne = jest.fn();
  const cancelByAccount = jest.fn();
  const changeStatus = jest.fn();
  let app: INestApplication<Server>;
  let authorization: string;
  let adminAuthorization: string;

  const get = (path: string, token = authorization) =>
    request(app.getHttpServer()).get(path).set('Authorization', token);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        JwtModule.register({
          secret: 'any_secret',
          signOptions: { expiresIn: '1h', jwtid: 'any_token_id' },
        }),
      ],
      controllers: [OrdersController, AdminOrdersController],
      providers: [
        ...exceptionFilterProviders,
        DbPlaceOrder,
        DbLoadAccountOrders,
        DbLoadOrders,
        DbCancelOrder,
        DbChangeOrderStatus,
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        {
          provide: RevokedTokenRepository,
          useValue: { isRevoked: () => Promise.resolve(false) },
        },
        { provide: APP_GUARD, useClass: RolesGuard },
        {
          provide: OrderRepository,
          useValue: {
            createFromCart,
            loadByAccount,
            loadOneByAccount,
            loadAll,
            loadOne,
            cancelByAccount,
            changeStatus,
          },
        },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    const jwtService = moduleRef.get(JwtService);
    authorization = `Bearer ${jwtService.sign({ sub: 7, role: Role.CUSTOMER })}`;
    adminAuthorization = `Bearer ${jwtService.sign({ sub: 1, role: Role.ADMIN })}`;
  });

  beforeEach(() => {
    createFromCart.mockReset().mockResolvedValue(order);
    loadByAccount.mockReset().mockResolvedValue({ items: [order], total: 6 });
    loadOneByAccount.mockReset().mockResolvedValue(order);
    loadAll.mockReset().mockResolvedValue({ items: [customerOrder], total: 6 });
    loadOne.mockReset().mockResolvedValue(customerOrder);
    cancelByAccount.mockReset().mockResolvedValue(order);
    changeStatus.mockReset().mockResolvedValue(customerOrder);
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

  it('lists only the orders of the token account', async () => {
    await get('/orders?page=2&limit=5&status=PAID&accountId=99').expect(200, {
      items: [order],
      total: 6,
      page: 2,
      limit: 5,
    });

    expect(loadByAccount).toHaveBeenCalledWith(7, {
      page: 2,
      limit: 5,
      status: 'PAID',
    });
    expect(loadAll).not.toHaveBeenCalled();
  });

  it('returns an order of the token account', async () => {
    await get('/orders/10').expect(200, order);

    expect(loadOneByAccount).toHaveBeenCalledWith(7, 10);
    expect(loadOne).not.toHaveBeenCalled();
  });

  it('responds 404 for an order the account does not own', async () => {
    loadOneByAccount.mockResolvedValue(null);

    await get('/orders/10').expect(404, notFound);
  });

  it('lists the orders of every account to an admin', async () => {
    await get('/admin/orders?status=PENDING', adminAuthorization).expect(200, {
      items: [customerOrder],
      total: 6,
      page: 1,
      limit: 20,
    });

    expect(loadAll).toHaveBeenCalledWith({
      page: 1,
      limit: 20,
      status: 'PENDING',
    });
  });

  it('returns any order to an admin', async () => {
    await get('/admin/orders/10', adminAuthorization).expect(
      200,
      customerOrder,
    );

    expect(loadOne).toHaveBeenCalledWith(10);
  });

  it('responds 404 to an admin when the order does not exist', async () => {
    loadOne.mockResolvedValue(null);

    await get('/admin/orders/10', adminAuthorization).expect(404, notFound);
  });

  it.each(['/admin/orders', '/admin/orders/10'])(
    'forbids %s to customers',
    async (path) => {
      await get(path).expect(403);

      expect(loadAll).not.toHaveBeenCalled();
      expect(loadOne).not.toHaveBeenCalled();
    },
  );

  it('cancels an order of the token account', async () => {
    await request(app.getHttpServer())
      .post('/orders/10/cancel')
      .set('Authorization', authorization)
      .expect(200, order);

    expect(cancelByAccount).toHaveBeenCalledWith(7, 10);
  });

  it('responds 404 when cancelling an order the account does not own', async () => {
    cancelByAccount.mockResolvedValue(null);

    await request(app.getHttpServer())
      .post('/orders/10/cancel')
      .set('Authorization', authorization)
      .expect(404, notFound);
  });

  const patchStatus = (body: object, token = adminAuthorization) =>
    request(app.getHttpServer())
      .patch('/admin/orders/10/status')
      .set('Authorization', token)
      .send(body);

  it.each(['PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED'])(
    'lets an admin change the status to %s',
    async (status) => {
      await patchStatus({ status }).expect(200, customerOrder);

      expect(changeStatus).toHaveBeenCalledWith(10, status);
    },
  );

  it('responds 409 for a change that is not allowed', async () => {
    changeStatus.mockRejectedValue(
      new InvalidOrderStatusError('PENDING', 'SHIPPED'),
    );

    await patchStatus({ status: 'SHIPPED' }).expect(409, {
      statusCode: 409,
      error: 'InvalidOrderStatusError',
      message: 'Order cannot change from PENDING to SHIPPED',
    });
  });

  it('responds 404 when the order to change does not exist', async () => {
    changeStatus.mockResolvedValue(null);

    await patchStatus({ status: 'PAID' }).expect(404, notFound);
  });

  it.each([{ status: 'PENDING' }, { status: 'paid' }, {}])(
    'rejects the status body %j',
    async (body) => {
      await patchStatus(body).expect(400);

      expect(changeStatus).not.toHaveBeenCalled();
    },
  );

  it('forbids customers to change the status', async () => {
    await patchStatus({ status: 'PAID' }, authorization).expect(403);

    expect(changeStatus).not.toHaveBeenCalled();
  });

  it.each([
    '/orders?status=paid',
    '/orders?status=',
    '/orders?page=0',
    '/orders?limit=101',
    '/orders/abc',
    '/admin/orders?status=OTHER',
    '/admin/orders/0',
  ])('rejects %s', async (path) => {
    await get(path, adminAuthorization).expect(400);
  });

  it.each([
    ['post', '/orders'],
    ['get', '/orders'],
    ['get', '/orders/10'],
    ['get', '/admin/orders'],
    ['get', '/admin/orders/10'],
    ['post', '/orders/10/cancel'],
    ['patch', '/admin/orders/10/status'],
  ] as const)('requires a token on %s %s', async (method, path) => {
    await request(app.getHttpServer())[method](path).expect(401);
  });
});
