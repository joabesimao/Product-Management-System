import { INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';
import { Role } from '../../../shared/constants/role';
import { InvalidOrderStatusError, NotFoundError } from '../../../shared/errors';
import { exceptionFilterProviders } from '../../../shared/filters';
import { RevokedTokenRepository } from '../../auth/domain/revoked-token.repository';
import { JwtAuthGuard } from '../../auth/http/jwt-auth.guard';
import { DbPayOrder } from '../application/db-pay-order';
import { DbSimulatePayment } from '../application/db-simulate-payment';
import { PaymentsController } from './payments.controller';

const payment = { id: 5, method: 'PIX', status: 'PENDING', amount: 10 };

describe('PaymentsController', () => {
  const pay = jest.fn();
  const simulate = jest.fn();
  let app: INestApplication<Server>;
  let authorization: string;

  const post = (path: string, body: object = {}) =>
    request(app.getHttpServer())
      .post(path)
      .set('Authorization', authorization)
      .send(body);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        JwtModule.register({
          secret: 'any_secret',
          signOptions: { expiresIn: '1h', jwtid: 'any_token_id' },
        }),
      ],
      controllers: [PaymentsController],
      providers: [
        ...exceptionFilterProviders,
        { provide: DbPayOrder, useValue: { pay } },
        { provide: DbSimulatePayment, useValue: { simulate } },
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        {
          provide: RevokedTokenRepository,
          useValue: { isRevoked: () => Promise.resolve(false) },
        },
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
    pay.mockReset().mockResolvedValue(payment);
    simulate.mockReset().mockResolvedValue({ ...payment, status: 'APPROVED' });
  });

  afterAll(() => app.close());

  it.each([
    { method: 'PIX' },
    { method: 'BOLETO' },
    { method: 'CARD', cardToken: 'any_token' },
  ])('pays the order of the account with %j', async (body) => {
    await post('/orders/10/payments', { ...body, amount: 1 }).expect(
      201,
      payment,
    );
    expect(pay).toHaveBeenCalledWith(7, 10, body);
  });

  it.each([
    {},
    { method: 'CASH' },
    { method: 'CARD' },
    { method: 'CARD', cardToken: '' },
    { method: 'CARD', cardToken: 'a'.repeat(101) },
  ])('rejects %j', async (body) => {
    await post('/orders/10/payments', body).expect(400);
    expect(pay).not.toHaveBeenCalled();
  });

  it('simulates the payment of a Pix or boleto', async () => {
    await post('/orders/10/payments/5/simulate').expect(200, {
      ...payment,
      status: 'APPROVED',
    });
    expect(simulate).toHaveBeenCalledWith(7, 10, 5);
  });

  it('responds 404 and 409 for domain errors', async () => {
    simulate.mockRejectedValueOnce(new NotFoundError('Payment'));
    await post('/orders/10/payments/5/simulate').expect(404);

    pay.mockRejectedValueOnce(new InvalidOrderStatusError('PAID', 'PAID'));
    await post('/orders/10/payments', { method: 'PIX' }).expect(409);
  });

  it('requires a token', async () => {
    const server = app.getHttpServer();
    await request(server).post('/orders/10/payments').expect(401);
    await request(server).post('/orders/10/payments/5/simulate').expect(401);
  });
});
