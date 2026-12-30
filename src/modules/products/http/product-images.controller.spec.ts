import { INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';
import { Role } from '../../../shared/constants/role';
import {
  ImageLimitError,
  InvalidImageError,
  InvalidImageOrderError,
  NotFoundError,
} from '../../../shared/errors';
import { exceptionFilterProviders } from '../../../shared/filters';
import { RevokedTokenRepository } from '../../auth/domain/revoked-token.repository';
import { JwtAuthGuard } from '../../auth/http/jwt-auth.guard';
import { RolesGuard } from '../../auth/http/roles.guard';
import { DbAddProductImage } from '../application/db-add-product-image';
import { DbRemoveProductImage } from '../application/db-remove-product-image';
import { DbReorderProductImages } from '../application/db-reorder-product-images';
import { ProductImagesController } from './product-images.controller';

const MAX_BYTES = 5 * 1024 * 1024;
const image = { id: 3, thumb: '/images/a-400.webp', full: '/images/a-1200' };

const validationError = (message: string) => ({
  statusCode: 400,
  error: 'ValidationError',
  message: 'Validation failed',
  errors: [message],
});

describe('ProductImagesController', () => {
  const add = jest.fn();
  const reorder = jest.fn();
  const remove = jest.fn();
  let app: INestApplication<Server>;
  let admin: string;
  let customer: string;

  const upload = (content = Buffer.from('content')) =>
    request(app.getHttpServer())
      .post('/products/7/images')
      .set('Authorization', admin)
      .attach('file', content, 'photo.jpg');

  const send = (method: 'post' | 'put' | 'delete', path: string) =>
    request(app.getHttpServer())[method](path).set('Authorization', admin);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        JwtModule.register({
          secret: 'any_secret',
          signOptions: { expiresIn: '1h', jwtid: 'any_token_id' },
        }),
      ],
      controllers: [ProductImagesController],
      providers: [
        ...exceptionFilterProviders,
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        {
          provide: RevokedTokenRepository,
          useValue: { isRevoked: () => Promise.resolve(false) },
        },
        { provide: APP_GUARD, useClass: RolesGuard },
        { provide: DbAddProductImage, useValue: { add } },
        { provide: DbReorderProductImages, useValue: { reorder } },
        { provide: DbRemoveProductImage, useValue: { remove } },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.listen(0);
    const jwt = moduleRef.get(JwtService);
    admin = `Bearer ${jwt.sign({ sub: 1, role: Role.ADMIN })}`;
    customer = `Bearer ${jwt.sign({ sub: 2, role: Role.CUSTOMER })}`;
  });

  beforeEach(() => {
    add.mockReset().mockResolvedValue(image);
    reorder.mockReset().mockResolvedValue([image]);
    remove.mockReset().mockResolvedValue(undefined);
  });

  afterAll(() => app.close());

  it('adds the uploaded file', async () => {
    await upload().expect(201, image);

    expect(add).toHaveBeenCalledWith(7, Buffer.from('content'));
  });

  it('accepts a file of exactly 5 MB', async () => {
    await upload(Buffer.alloc(MAX_BYTES)).expect(201);
  });

  it('responds 413 above 5 MB', async () => {
    await upload(Buffer.alloc(MAX_BYTES + 1)).expect(413);

    expect(add).not.toHaveBeenCalled();
  });

  it('requires a file', async () => {
    await send('post', '/products/7/images').expect(
      400,
      validationError('file: is required'),
    );
    await send('post', '/products/7/images')
      .send({ file: 'text' })
      .expect(400, validationError('file: is required'));

    expect(add).not.toHaveBeenCalled();
  });

  it.each([
    [
      'another field name',
      () =>
        send('post', '/products/7/images').attach(
          'photo',
          Buffer.from('a'),
          'a.jpg',
        ),
    ],
    ['a second file', () => upload().attach('file', Buffer.from('b'), 'b.jpg')],
    ['a text field', () => upload().field('name', 'any')],
  ])('rejects %s', async (_, makeRequest) => {
    const response = await makeRequest().expect(400);

    expect(response.body).toMatchObject({
      error: 'ValidationError',
      errors: [expect.stringMatching(/^file: /)],
    });
    expect(add).not.toHaveBeenCalled();
  });

  it('answers an invalid image as a validation error', async () => {
    add.mockRejectedValue(new InvalidImageError());

    await upload().expect(
      400,
      validationError('file: File must be a valid JPEG, PNG or WebP image'),
    );
  });

  it.each([
    [409, new ImageLimitError()],
    [404, new NotFoundError('Product')],
  ])('responds %d when the use case rejects', async (status, error) => {
    add.mockRejectedValue(error);

    await upload().expect(status, {
      statusCode: status,
      error: error.name,
      message: error.message,
    });
  });

  it('keeps the id validation of the route', async () => {
    await send('post', '/products/abc/images')
      .attach('file', Buffer.from('a'), 'a.jpg')
      .expect(400, validationError('id: must be a positive integer'));
  });

  it.each([
    [401, ''],
    [403, 'customer'],
  ])(
    'responds %d instead of 413, before reading the upload',
    async (status, account) => {
      await request(app.getHttpServer())
        .post('/products/7/images')
        .set('Authorization', account ? customer : '')
        .attach('file', Buffer.alloc(MAX_BYTES + 1), 'a.jpg')
        .expect(status);

      expect(add).not.toHaveBeenCalled();
    },
  );

  it('reorders the images', async () => {
    await send('put', '/products/7/images/order')
      .send({ imageIds: [3, 2] })
      .expect(200, [image]);

    expect(reorder).toHaveBeenCalledWith(7, [3, 2]);
  });

  it.each([[[]], [[0]], [[1.5]], [['1']], [[1, 2, 3, 4, 5, 6]], [undefined]])(
    'rejects the order %j',
    async (imageIds) => {
      await send('put', '/products/7/images/order')
        .send({ imageIds })
        .expect(400);

      expect(reorder).not.toHaveBeenCalled();
    },
  );

  it('responds 409 to an order that does not match the images', async () => {
    reorder.mockRejectedValue(new InvalidImageOrderError());

    await send('put', '/products/7/images/order')
      .send({ imageIds: [1] })
      .expect(409);
  });

  it('removes an image', async () => {
    await send('delete', '/products/7/images/3').expect(204);

    expect(remove).toHaveBeenCalledWith(7, 3);
  });

  it('responds 404 when the image does not exist', async () => {
    remove.mockRejectedValue(new NotFoundError('Image'));

    await send('delete', '/products/7/images/3').expect(404);
  });

  it.each([
    ['put', '/products/7/images/order'],
    ['delete', '/products/7/images/3'],
  ] as const)('restricts %s %s to admins', async (method, path) => {
    await request(app.getHttpServer())[method](path).expect(401);
    await request(app.getHttpServer())
      [method](path)
      .set('Authorization', customer)
      .expect(403);
  });
});
