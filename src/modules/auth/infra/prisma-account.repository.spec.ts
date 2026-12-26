import { Prisma } from '@prisma/client';
import { Role } from '../../../shared/constants/role';
import { EmailInUseError } from '../../../shared/errors';
import { PrismaService } from '../../../infra/db/prisma/prisma-service';
import { PrismaAccountRepository } from './prisma-account.repository';

const data = {
  name: 'any_name',
  email: 'any_email@mail.com',
  password: 'hashed_password',
  role: Role.ADMIN,
};

const makeSut = () => {
  const prisma = { account: { create: jest.fn(), findUnique: jest.fn() } };
  const sut = new PrismaAccountRepository(prisma as unknown as PrismaService);
  return { sut, prisma };
};

describe('PrismaAccountRepository', () => {
  it('creates the account with the model fields only', async () => {
    const { sut, prisma } = makeSut();
    prisma.account.create.mockResolvedValueOnce({ id: 1, ...data });
    const input = { ...data, extra: 'any_value' };

    await expect(sut.add(input)).resolves.toEqual({ id: 1, ...data });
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

  it('loads the account by email', async () => {
    const { sut, prisma } = makeSut();
    prisma.account.findUnique.mockResolvedValueOnce({ id: 1, ...data });

    await expect(sut.loadByEmail(data.email)).resolves.toEqual({
      id: 1,
      ...data,
    });
    expect(prisma.account.findUnique).toHaveBeenCalledWith({
      where: { email: data.email },
    });
  });
});
