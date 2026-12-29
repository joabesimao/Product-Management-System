import { Logger } from '@nestjs/common';
import { OrderRepository } from '../domain/order.repository';
import { DbExpireOrders } from './db-expire-orders';

const before = new Date('2026-12-28T12:00:00.000Z');
const ids = (from: number, count: number) =>
  Array.from({ length: count }, (_, index) => from + index);

const makeSut = (...batches: number[][]) => {
  const loadPendingIds = jest.fn().mockResolvedValue([]);
  batches.forEach((batch) => loadPendingIds.mockResolvedValueOnce(batch));
  const expire = jest.fn().mockResolvedValue(true);
  const sut = new DbExpireOrders({
    loadPendingIds,
    expire,
  } as unknown as OrderRepository);
  return { sut, loadPendingIds, expire };
};

describe('DbExpireOrders', () => {
  it('goes through every batch', async () => {
    const { sut, loadPendingIds, expire } = makeSut(ids(1, 100), [101]);

    await expect(sut.expire(before)).resolves.toBe(101);
    expect(loadPendingIds.mock.calls).toEqual([
      [before, 0, 100],
      [before, 100, 100],
    ]);
    expect(expire).toHaveBeenCalledTimes(101);
  });

  it('does not count orders paid or cancelled in the meantime', async () => {
    const { sut, expire } = makeSut([1, 2]);
    expire.mockResolvedValueOnce(false);

    await expect(sut.expire(before)).resolves.toBe(1);
  });

  it('continues after an order that fails', async () => {
    const log = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    const { sut, expire } = makeSut([1, 2]);
    expire.mockRejectedValueOnce(new Error('timeout'));

    await expect(sut.expire(before)).resolves.toBe(1);
    expect(expire).toHaveBeenLastCalledWith(2);
    expect(log).toHaveBeenCalledTimes(1);
    log.mockRestore();
  });

  it('stops between orders when aborted', async () => {
    const { sut, expire } = makeSut([1, 2, 3]);
    const controller = new AbortController();
    expire.mockImplementationOnce(() => {
      controller.abort();
      return Promise.resolve(true);
    });

    await expect(sut.expire(before, controller.signal)).resolves.toBe(1);
    expect(expire).toHaveBeenCalledTimes(1);
  });
});
