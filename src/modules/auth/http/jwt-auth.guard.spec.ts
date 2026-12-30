import { Controller, Get, INestApplication, Req } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';
import { Role } from '../../../shared/constants/role';
import { Public } from '../../../shared/decorators/public.decorator';
import type { AuthenticatedRequest } from './authenticated-request';
import { RevokedTokenRepository } from '../domain/revoked-token.repository';
import { JwtAuthGuard } from './jwt-auth.guard';

@Controller('mixed')
class MixedController {
  @Get('private')
  findPrivate(@Req() request: AuthenticatedRequest) {
    return request.user;
  }

  @Public()
  @Get('public')
  findPublic() {
    return { ok: true };
  }
}

@Public()
@Controller('open')
class OpenController {
  @Get()
  find() {
    return { ok: true };
  }
}

const payload = { sub: 1, role: Role.CUSTOMER };

const claims = {
  ...payload,
  jti: 'any_token_id',
  exp: Math.floor(Date.now() / 1000) + 3600,
};

const unauthorized = (message: string) => ({
  statusCode: 401,
  error: 'Unauthorized',
  message,
});

describe('JwtAuthGuard', () => {
  let app: INestApplication<Server>;
  let token: string;
  const isRevoked = jest.fn();

  const getPrivate = (authorization: string) =>
    request(app.getHttpServer())
      .get('/mixed/private')
      .set('Authorization', authorization);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        JwtModule.register({
          secret: 'any_secret',
          signOptions: { expiresIn: '1h', jwtid: 'any_token_id' },
        }),
      ],
      controllers: [MixedController, OpenController],
      providers: [
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: RevokedTokenRepository, useValue: { isRevoked } },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    token = moduleRef.get(JwtService).sign(payload);
  });

  beforeEach(() => isRevoked.mockReset().mockResolvedValue(false));

  afterAll(() => app.close());

  it.each(['Bearer', 'bearer'])(
    'attaches the token user with the %s scheme',
    async (scheme) => {
      await getPrivate(`${scheme} ${token}`).expect(200, {
        id: 1,
        role: Role.CUSTOMER,
      });
    },
  );

  it('rejects a token of a closed session', async () => {
    isRevoked.mockResolvedValueOnce(true);

    await getPrivate(`Bearer ${token}`).expect(
      401,
      unauthorized('Invalid token'),
    );
    expect(isRevoked).toHaveBeenCalledWith('any_token_id');
  });

  it('answers 500, not 401, when the session cannot be checked', async () => {
    isRevoked.mockRejectedValueOnce(new Error('db down'));

    await getPrivate(`Bearer ${token}`).expect(500);
  });

  it('protects routes by default', async () => {
    await request(app.getHttpServer())
      .get('/mixed/private')
      .expect(401, unauthorized('Token not provided'));
  });

  it('rejects a token without the Bearer scheme', async () => {
    await getPrivate(token).expect(401, unauthorized('Token not provided'));
  });

  it('rejects an invalid token', async () => {
    await getPrivate('Bearer invalid').expect(
      401,
      unauthorized('Invalid token'),
    );
  });

  it('rejects a token signed with another secret', async () => {
    const foreign = new JwtService({ secret: 'other_secret' }).sign(payload);

    await getPrivate(`Bearer ${foreign}`).expect(
      401,
      unauthorized('Invalid token'),
    );
  });

  it('rejects an expired token', async () => {
    const expired = new JwtService({ secret: 'any_secret' }).sign(payload, {
      expiresIn: -1,
    });

    await getPrivate(`Bearer ${expired}`).expect(
      401,
      unauthorized('Invalid token'),
    );
  });

  it.each([
    ['without a role', { ...claims, role: undefined }],
    ['with an unknown role', { ...claims, role: 'OWNER' }],
    ['without an account id', { ...claims, sub: undefined }],
    ['without an id', { ...claims, jti: undefined }],
    ['without an expiration', { ...claims, exp: undefined }],
  ])('rejects a token %s', async (_, changed) => {
    const outdated = new JwtService({ secret: 'any_secret' }).sign(
      JSON.parse(JSON.stringify(changed)) as object,
    );

    await getPrivate(`Bearer ${outdated}`).expect(
      401,
      unauthorized('Invalid token'),
    );
  });

  it.each(['/mixed/public', '/open'])(
    'allows %s without a token',
    async (path) => {
      await request(app.getHttpServer()).get(path).expect(200, { ok: true });
    },
  );
});
