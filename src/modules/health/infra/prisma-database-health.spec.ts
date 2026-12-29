import { PrismaService } from '../../../infra/db/prisma/prisma-service';
import { PrismaDatabaseHealth } from './prisma-database-health';

const makeSut = () => {
  const $queryRaw = jest.fn().mockResolvedValue([]);
  const sut = new PrismaDatabaseHealth({
    $queryRaw,
  } as unknown as PrismaService);
  return { sut, $queryRaw };
};

describe('PrismaDatabaseHealth', () => {
  it('queries the database', async () => {
    const { sut, $queryRaw } = makeSut();

    await expect(sut.check()).resolves.toBeUndefined();
    expect($queryRaw).toHaveBeenCalledTimes(1);
  });

  it('rejects when the database fails', async () => {
    const { sut, $queryRaw } = makeSut();
    $queryRaw.mockRejectedValueOnce(new Error('unreachable'));

    await expect(sut.check()).rejects.toThrow('unreachable');
  });
});
