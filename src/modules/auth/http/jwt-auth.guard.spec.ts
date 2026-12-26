import { Controller, Get, INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';
import { Public } from '../../../shared/decorators/public.decorator';
import { JwtAuthGuard } from './jwt-auth.guard';

@Controller('mixed')
class MixedController {
  @Get('private')
  findPrivate() {
    return { ok: true };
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

const unauthorized = (message: string) => ({
  statusCode: 401,
  error: 'Unauthorized',
  message,
});

describe('JwtAuthGuard', () => {
  let app: INestApplication<Server>;
  let token: string;

  const getPrivate = (authorization: string) =>
    request(app.getHttpServer())
      .get('/mixed/private')
      .set('Authorization', authorization);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [JwtModule.register({ secret: 'any_secret' })],
      controllers: [MixedController, OpenController],
      providers: [{ provide: APP_GUARD, useClass: JwtAuthGuard }],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    token = moduleRef.get(JwtService).sign({ sub: 1 });
  });

  afterAll(() => app.close());

  it.each(['Bearer', 'bearer'])(
    'accepts a valid token with the %s scheme',
    async (scheme) => {
      await getPrivate(`${scheme} ${token}`).expect(200, { ok: true });
    },
  );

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
    const foreign = new JwtService({ secret: 'other_secret' }).sign({ sub: 1 });

    await getPrivate(`Bearer ${foreign}`).expect(
      401,
      unauthorized('Invalid token'),
    );
  });

  it('rejects an expired token', async () => {
    const expired = new JwtService({ secret: 'any_secret' }).sign(
      { sub: 1 },
      { expiresIn: -1 },
    );

    await getPrivate(`Bearer ${expired}`).expect(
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
