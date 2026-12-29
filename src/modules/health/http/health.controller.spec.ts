import { Logger, ServiceUnavailableException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Public } from '../../../shared/decorators/public.decorator';
import { HealthController } from './health.controller';

const makeSut = () => {
  const database = { check: jest.fn().mockResolvedValue(undefined) };
  const sut = new HealthController(database);
  return { sut, database };
};

describe('HealthController', () => {
  it('is public', () => {
    const handler = Object.getOwnPropertyDescriptor(
      HealthController.prototype,
      'check',
    )?.value as () => unknown;

    expect(new Reflector().get(Public, handler)).toBe(true);
  });

  it('reports ok when the database answers', async () => {
    const { sut, database } = makeSut();

    await expect(sut.check()).resolves.toEqual({ status: 'ok' });
    expect(database.check).toHaveBeenCalledTimes(1);
  });

  it('answers 503 without leaking the cause when the database fails', async () => {
    const log = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    const { sut, database } = makeSut();
    database.check.mockRejectedValue(new Error('secret host unreachable'));

    const error = await sut.check().catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(ServiceUnavailableException);
    expect((error as ServiceUnavailableException).getResponse()).toEqual({
      statusCode: 503,
      error: 'ServiceUnavailable',
      message: 'Database unavailable',
    });
    expect(log).toHaveBeenCalledWith('secret host unreachable');
    log.mockRestore();
  });
});
