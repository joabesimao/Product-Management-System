import { INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';
import { NotFoundError } from '../../../shared/errors';
import { exceptionFilterProviders } from '../../../shared/filters';
import { RevokedTokenRepository } from '../../auth/domain/revoked-token.repository';
import { JwtAuthGuard } from '../../auth/http/jwt-auth.guard';
import { DbLoadImageFile } from '../application/db-load-image-file';
import { ImagesController } from './images.controller';

const name = '3f2b8c1a-9d4e-4f6a-b2c3-1a2b3c4d5e6f-400.webp';

describe('ImagesController', () => {
  const load = jest.fn();
  let app: INestApplication<Server>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        JwtModule.register({
          secret: 'any_secret',
          signOptions: { expiresIn: '1h', jwtid: 'any_token_id' },
        }),
      ],
      controllers: [ImagesController],
      providers: [
        ...exceptionFilterProviders,
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        {
          provide: RevokedTokenRepository,
          useValue: { isRevoked: () => Promise.resolve(false) },
        },
        { provide: DbLoadImageFile, useValue: { load } },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  beforeEach(() => {
    load.mockReset().mockResolvedValue(Buffer.from('webp-content'));
  });

  afterAll(() => app.close());

  it('serves the file without a token, with long cache headers', async () => {
    const response = await request(app.getHttpServer())
      .get(`/images/${name}`)
      .expect(200)
      .expect('Content-Type', 'image/webp')
      .expect('Cache-Control', 'public, max-age=31536000, immutable')
      .expect('X-Content-Type-Options', 'nosniff');

    expect(response.body).toEqual(Buffer.from('webp-content'));
    expect(load).toHaveBeenCalledWith(name);
  });

  it('responds 404 without cache headers to a missing file', async () => {
    load.mockRejectedValue(new NotFoundError('Image'));

    const response = await request(app.getHttpServer())
      .get(`/images/${name}`)
      .expect(404);

    expect(response.headers['cache-control']).toBeUndefined();
  });

  it.each([
    '..%2F..%2F.env',
    `..%2F${name}`,
    name.replace('400', '800'),
    name.replace('.webp', '.png'),
    name.toUpperCase(),
    'photo-400.webp',
  ])('does not look up %s', async (file) => {
    await request(app.getHttpServer()).get(`/images/${file}`).expect(404);

    expect(load).not.toHaveBeenCalled();
  });
});
