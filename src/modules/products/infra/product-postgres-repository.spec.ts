import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../infra/db/prisma/prisma-service';
import { ProductPostgresRepository } from './product-postgres-repository';

const product = {
  id: 1,
  name: 'any_name',
  description: 'any_description',
  price: 1,
  stock: 10,
  category: 'any_category',
  status: true,
};

const recordNotFound = () =>
  new Prisma.PrismaClientKnownRequestError('Record not found', {
    code: 'P2025',
    clientVersion: 'test',
  });

const makeSut = () => {
  const prisma = {
    product: {
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };
  const sut = new ProductPostgresRepository(prisma as unknown as PrismaService);
  return { sut, prisma };
};

describe('ProductPostgresRepository', () => {
  describe('loadOne', () => {
    it('returns null when the product does not exist', async () => {
      const { sut, prisma } = makeSut();
      prisma.product.findUnique.mockResolvedValueOnce(null);

      await expect(sut.loadOne(1)).resolves.toBeNull();
    });
  });

  describe('update', () => {
    it('returns the updated product', async () => {
      const { sut, prisma } = makeSut();
      prisma.product.update.mockResolvedValueOnce(product);

      await expect(sut.update(1, { stock: 10 })).resolves.toEqual(product);
    });

    it('returns null when the product does not exist', async () => {
      const { sut, prisma } = makeSut();
      prisma.product.update.mockRejectedValueOnce(recordNotFound());

      await expect(sut.update(1, { stock: 10 })).resolves.toBeNull();
    });

    it('rethrows other errors', async () => {
      const { sut, prisma } = makeSut();
      prisma.product.update.mockRejectedValueOnce(new Error('db down'));

      await expect(sut.update(1, { stock: 10 })).rejects.toThrow('db down');
    });
  });

  describe('delete', () => {
    it('returns true when the product is deleted', async () => {
      const { sut, prisma } = makeSut();
      prisma.product.delete.mockResolvedValueOnce(product);

      await expect(sut.delete(1)).resolves.toBe(true);
    });

    it('returns false when the product does not exist', async () => {
      const { sut, prisma } = makeSut();
      prisma.product.delete.mockRejectedValueOnce(recordNotFound());

      await expect(sut.delete(1)).resolves.toBe(false);
    });

    it('rethrows other errors', async () => {
      const { sut, prisma } = makeSut();
      prisma.product.delete.mockRejectedValueOnce(new Error('db down'));

      await expect(sut.delete(1)).rejects.toThrow('db down');
    });
  });
});
