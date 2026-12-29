import {
  Controller,
  Get,
  INestApplication,
  Logger,
  Post,
} from '@nestjs/common';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerModule, ThrottlerStorage } from '@nestjs/throttler';
import request from 'supertest';
import type { Server } from 'node:http';
import { ApiThrottlerGuard, SkipApiThrottle } from './api-throttler.guard';

@Controller()
class AnyController {
  @Get('one')
  one() {
    return {};
  }

  @Post('two')
  two() {
    return {};
  }

  @SkipApiThrottle()
  @Get('free')
  free() {
    return {};
  }
}

describe('ApiThrottlerGuard', () => {
  let app: INestApplication<Server>;

  beforeEach(async () => {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    const moduleRef = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([])],
      controllers: [AnyController],
      providers: [
        {
          provide: APP_GUARD,
          inject: [ThrottlerStorage, Reflector],
          useFactory: (storage: ThrottlerStorage, reflector: Reflector) =>
            new ApiThrottlerGuard(2, storage, reflector),
        },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await app.close();
  });

  it('counts the requests of every route together', async () => {
    const server = app.getHttpServer();
    await request(server).get('/one').expect(200);
    await request(server).post('/two').expect(201);

    const response = await request(server).get('/one').expect(429, {
      statusCode: 429,
      error: 'Too Many Requests',
      message: 'Too many requests, try again later',
    });
    expect(response.headers['retry-after']).toBe('60');
  });

  it('never limits the routes that skip it', async () => {
    const server = app.getHttpServer();
    for (let i = 0; i < 4; i++) await request(server).get('/free').expect(200);

    await request(server).get('/one').expect(200);
  });
});
