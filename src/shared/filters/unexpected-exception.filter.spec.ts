import {
  Controller,
  Get,
  INestApplication,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import { throwError } from 'rxjs';
import request from 'supertest';
import { NotFoundError } from '../errors';
import { exceptionFilterProviders } from '.';

const unexpectedError = new Error('connection refused at db:5432');

@Controller()
class ThrowingController {
  @Get('unexpected')
  unexpected() {
    throw unexpectedError;
  }

  @Get('non-error')
  nonError() {
    return throwError(() => 'plain string');
  }

  @Get('domain')
  domain() {
    throw new NotFoundError('Product');
  }

  @Get('http')
  http() {
    throw new UnauthorizedException('Invalid token');
  }

  @Get('http-error')
  httpError() {
    throw Object.assign(new Error('request entity too large'), {
      statusCode: 413,
    });
  }
}

const serverErrorBody = {
  statusCode: 500,
  error: 'ServerError',
  message: 'Internal server error',
};

describe('exception filters', () => {
  let app: INestApplication<Server>;
  let logError: jest.SpyInstance;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ThrowingController],
      providers: exceptionFilterProviders,
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  beforeEach(() => {
    logError = jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => {
    logError.mockRestore();
  });

  afterAll(async () => {
    await app.close();
  });

  it('responds a generic 500 and logs the cause of an unexpected error', async () => {
    await request(app.getHttpServer())
      .get('/unexpected')
      .expect(500, serverErrorBody);

    expect(logError).toHaveBeenCalledTimes(1);
    expect(logError).toHaveBeenCalledWith(
      unexpectedError.message,
      unexpectedError.stack,
    );
  });

  it('responds a generic 500 when the thrown value is not an error', async () => {
    await request(app.getHttpServer())
      .get('/non-error')
      .expect(500, serverErrorBody);

    expect(logError).toHaveBeenCalledWith('plain string');
  });

  it('leaves domain errors to the domain filter', async () => {
    await request(app.getHttpServer()).get('/domain').expect(404, {
      statusCode: 404,
      error: 'NotFoundError',
      message: 'Product not found',
    });
  });

  it('keeps the response of http exceptions', async () => {
    await request(app.getHttpServer()).get('/http').expect(401, {
      message: 'Invalid token',
      error: 'Unauthorized',
      statusCode: 401,
    });
  });

  it('keeps the status of http errors raised by the body parser', async () => {
    await request(app.getHttpServer()).get('/http-error').expect(413, {
      statusCode: 413,
      message: 'request entity too large',
    });
  });
});
