import { Prisma } from '@prisma/client';
import { EmailInUseError } from '../../../../shared/errors';
import { PrismaService } from '../../prisma/prisma-service';
import { AccountPostgresRepository } from './account-postgres-repository';

const data = {
  name: 'any_name',
  email: 'any_email@mail.com',
  password: 'hashed_password',
};

const makeSut = () => {
  const prisma = { account: { create: jest.fn(), findUnique: jest.fn() } };
  const sut = new AccountPostgresRepository(prisma as unknown as PrismaService);
  return { sut, prisma };
};

describe('AccountPostgresRepository', () => {
  it('returns the created account', async () => {
    const { sut, prisma } = makeSut();
    prisma.account.create.mockResolvedValueOnce({ id: 1, ...data });

    await expect(sut.add(data)).resolves.toEqual({ id: 1, ...data });
    expect(prisma.account.create).toHaveBeenCalledWith({ data });
  });

  it('throws EmailInUseError when the email already exists', async () => {
    const { sut, prisma } = makeSut();
    prisma.account.create.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    );

    await expect(sut.add(data)).rejects.toThrow(EmailInUseError);
  });

  it('rethrows other errors', async () => {
    const { sut, prisma } = makeSut();
    prisma.account.create.mockRejectedValueOnce(new Error('db down'));

    await expect(sut.add(data)).rejects.toThrow('db down');
  });
});
