import { Logger, ServiceUnavailableException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../../infra/db/prisma/prisma-service';
import { Public } from '../../../shared/decorators/public.decorator';
import { HealthController } from './health.controller';

const makeSut = () => {
  const prisma = { $queryRaw: jest.fn().mockResolvedValue([]) };
  const sut = new HealthController(prisma as unknown as PrismaService);
  return { sut, prisma };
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
    const { sut, prisma } = makeSut();

    await expect(sut.check()).resolves.toEqual({ status: 'ok' });
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
  });

  it('answers 503 without leaking the cause when the database fails', async () => {
    const log = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    const { sut, prisma } = makeSut();
    prisma.$queryRaw.mockRejectedValue(new Error('secret host unreachable'));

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
