import { PrismaService } from '../../../infra/db/prisma/prisma-service';
import { PrismaRevokedTokenRepository } from './prisma-revoked-token.repository';

const makeSut = () => {
  const revokedToken = {
    createMany: jest.fn().mockResolvedValue({ count: 1 }),
    deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
    findUnique: jest.fn().mockResolvedValue(null),
  };
  const sut = new PrismaRevokedTokenRepository({
    revokedToken,
  } as unknown as PrismaService);
  return { sut, revokedToken };
};

describe('PrismaRevokedTokenRepository', () => {
  it('stores the token until it expires, even when repeated', async () => {
    const { sut, revokedToken } = makeSut();
    const expiresAt = new Date('2026-12-30T13:00:00.000Z');

    await sut.revoke({ tokenId: 'any_id', expiresAt });

    expect(revokedToken.createMany).toHaveBeenCalledWith({
      data: [{ id: 'any_id', expiresAt }],
      skipDuplicates: true,
    });
  });

  it('removes the tokens that already expired', async () => {
    const now = new Date('2026-12-30T12:00:00.000Z');
    jest.useFakeTimers({ now });
    const { sut, revokedToken } = makeSut();

    await sut.revoke({ tokenId: 'any_id', expiresAt: now });
    jest.useRealTimers();

    expect(revokedToken.deleteMany).toHaveBeenCalledWith({
      where: { expiresAt: { lt: now } },
    });
  });

  it.each([
    [{ id: 'any_id' }, true],
    [null, false],
  ])('finds %j and answers %s', async (record, expected) => {
    const { sut, revokedToken } = makeSut();
    revokedToken.findUnique.mockResolvedValueOnce(record);

    await expect(sut.isRevoked('any_id')).resolves.toBe(expected);
    expect(revokedToken.findUnique).toHaveBeenCalledWith({
      where: { id: 'any_id' },
      select: { id: true },
    });
  });
});
