import { ThrottlerModule } from '@nestjs/throttler';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { DbAddAccount } from '../application/db-add-account';
import { DbAuthentication } from '../application/db-authentication';
import { authThrottlers } from './auth-throttler.guard';
import { AuthController } from './auth.controller';

const tooManyRequests = {
  statusCode: 429,
  error: 'Too Many Requests',
  message: 'Too many attempts, try again later',
};

describe('AuthThrottlerGuard', () => {
  const auth = jest.fn().mockResolvedValue('any_token');
  const add = jest.fn().mockResolvedValue({ id: 1 });
  let app: NestExpressApplication;

  const post = (path: string, body: object, ip = '10.0.0.1') =>
    request(app.getHttpServer())
      .post(path)
      .set('X-Forwarded-For', ip)
      .send(body);
  const login = (email: string, ip?: string) =>
    post('/auth/login', { email, password: 'any_password' }, ip);
  const repeat = async (
    times: number,
    action: (i: number) => Promise<unknown>,
  ) => {
    for (let i = 0; i < times; i++) await action(i);
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot(authThrottlers)],
      controllers: [AuthController],
      providers: [
        { provide: DbAuthentication, useValue: { auth } },
        { provide: DbAddAccount, useValue: { add } },
      ],
    }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    app.set('trust proxy', 1);
    await app.init();
  });

  afterEach(() => app.close());

  it('blocks the eleventh login for the same email and ip', async () => {
    await repeat(10, () => login('any@mail.com').expect(200));

    const response = await login('ANY@mail.com').expect(429, tooManyRequests);

    expect(response.headers['retry-after']).toBe('900');
    expect(auth).toHaveBeenCalledTimes(10);
  });

  it('keeps other emails and other ips free', async () => {
    await repeat(11, () => login('any@mail.com'));

    await login('other@mail.com').expect(200);
    await login('any@mail.com', '10.0.0.2').expect(200);
  });

  it('ignores a forged X-Forwarded-For without a trusted proxy', async () => {
    app.set('trust proxy', 0);
    await repeat(10, (i) => login('any@mail.com', `10.0.1.${i}`).expect(200));

    await login('any@mail.com', '10.0.1.99').expect(429, tooManyRequests);
  });

  it('blocks an ip that tries many emails', async () => {
    await repeat(30, (i) => login(`user${i}@mail.com`).expect(200));

    const response = await login('last@mail.com').expect(429, tooManyRequests);

    expect(response.headers['retry-after']).toBe('60');
  });

  it('limits signup by ip only', async () => {
    const body = {
      name: 'any_name',
      email: 'any@mail.com',
      password: 'any_password',
    };
    await repeat(30, () => post('/auth/signup', body).expect(201));

    await post('/auth/signup', body).expect(429, tooManyRequests);
  });

  it('leaves malformed bodies to the validation', async () => {
    await post('/auth/login', { email: { any: 'value' } }).expect(400);
    await request(app.getHttpServer()).post('/auth/login').expect(400);
  });
});
