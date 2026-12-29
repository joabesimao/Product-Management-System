import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../../infra/config/env';
import { DbExpireOrders } from '../application/db-expire-orders';
import {
  EXPIRATION_INTERVAL,
  OrderExpirationJob,
} from './order-expiration.job';

jest.mock('@nestjs/config', () => ({ ConfigService: class ConfigService {} }));

const now = new Date('2026-12-28T12:00:00.000Z');

const makeSut = () => {
  const expire = jest.fn<Promise<number>, [Date, AbortSignal]>();
  expire.mockResolvedValue(0);
  const sut = new OrderExpirationJob(
    { expire } as unknown as DbExpireOrders,
    { get: () => 24 } as unknown as ConfigService<Env, true>,
  );
  return { sut, expire };
};

describe('OrderExpirationJob', () => {
  beforeEach(() => jest.useFakeTimers({ now }));
  afterEach(() => jest.useRealTimers());

  it('expires the orders older than the configured hours', async () => {
    const { sut, expire } = makeSut();
    sut.onApplicationBootstrap();
    expect(expire).not.toHaveBeenCalled();

    await jest.advanceTimersByTimeAsync(EXPIRATION_INTERVAL);

    expect(expire).toHaveBeenCalledTimes(1);
    expect(expire.mock.calls[0][0]).toEqual(
      new Date('2026-12-27T12:05:00.000Z'),
    );
    await sut.onModuleDestroy();
  });

  it('does not start a run while another is in progress', async () => {
    const { sut, expire } = makeSut();
    let finish: (count: number) => void = () => {};
    expire.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
    sut.onApplicationBootstrap();

    await jest.advanceTimersByTimeAsync(EXPIRATION_INTERVAL * 2);
    expect(expire).toHaveBeenCalledTimes(1);

    finish(0);
    await jest.advanceTimersByTimeAsync(EXPIRATION_INTERVAL);
    expect(expire).toHaveBeenCalledTimes(2);
    await sut.onModuleDestroy();
  });

  it('keeps running after a failure', async () => {
    const log = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    const { sut, expire } = makeSut();
    expire.mockRejectedValueOnce(new Error('database is down'));
    sut.onApplicationBootstrap();

    await jest.advanceTimersByTimeAsync(EXPIRATION_INTERVAL * 2);

    expect(expire).toHaveBeenCalledTimes(2);
    expect(log).toHaveBeenCalledTimes(1);
    log.mockRestore();
    await sut.onModuleDestroy();
  });

  it('waits for the current run when the application stops', async () => {
    const { sut, expire } = makeSut();
    let finish: (count: number) => void = () => {};
    expire.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
    sut.onApplicationBootstrap();
    await jest.advanceTimersByTimeAsync(EXPIRATION_INTERVAL);

    let stopped = false;
    const stopping = sut.onModuleDestroy().then(() => (stopped = true));
    await jest.advanceTimersByTimeAsync(EXPIRATION_INTERVAL);

    expect(expire.mock.calls[0][1].aborted).toBe(true);
    expect(stopped).toBe(false);
    finish(0);
    await stopping;
    expect(expire).toHaveBeenCalledTimes(1);
  });
});
