import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../infra/db/prisma/prisma-service';
import { PrismaProductRepository } from './prisma-product.repository';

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
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };
  const sut = new PrismaProductRepository(prisma as unknown as PrismaService);
  return { sut, prisma };
};

describe('PrismaProductRepository', () => {
  describe('add', () => {
    it('creates the product with the model fields only', async () => {
      const { sut, prisma } = makeSut();
      prisma.product.create.mockResolvedValueOnce(product);
      const { id, ...data } = product;

      await expect(sut.add(product)).resolves.toEqual({ id, ...data });
      expect(prisma.product.create).toHaveBeenCalledWith({ data });
    });
  });

  describe('loadAll', () => {
    it('returns the requested slice in a stable order and the total', async () => {
      const { sut, prisma } = makeSut();
      prisma.product.findMany.mockResolvedValueOnce([product]);
      prisma.product.count.mockResolvedValueOnce(21);

      await expect(sut.loadAll({ page: 3, limit: 10 })).resolves.toEqual({
        items: [product],
        total: 21,
      });
      expect(prisma.product.findMany).toHaveBeenCalledWith({
        where: { status: true },
        orderBy: { id: 'asc' },
        skip: 20,
        take: 10,
      });
    });

    it('applies the same filters to the items and the total', async () => {
      const { sut, prisma } = makeSut();
      prisma.product.findMany.mockResolvedValueOnce([product]);
      prisma.product.count.mockResolvedValueOnce(1);

      await sut.loadAll({
        page: 1,
        limit: 10,
        category: 'any_category',
        search: 'any',
      });

      const match = { contains: 'any', mode: 'insensitive' };
      const where = {
        category: 'any_category',
        status: true,
        OR: [{ name: match }, { description: match }],
      };
      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where }),
      );
      expect(prisma.product.count).toHaveBeenCalledWith({ where });
    });

    it('includes the inactive products when requested', async () => {
      const { sut, prisma } = makeSut();
      prisma.product.findMany.mockResolvedValueOnce([]);
      prisma.product.count.mockResolvedValueOnce(0);

      await sut.loadAll({ page: 1, limit: 10, includeInactive: true });

      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: {} }),
      );
      expect(prisma.product.count).toHaveBeenCalledWith({ where: {} });
    });

    it('searches for wildcard characters literally', async () => {
      const { sut, prisma } = makeSut();
      prisma.product.findMany.mockResolvedValueOnce([]);
      prisma.product.count.mockResolvedValueOnce(0);

      await sut.loadAll({ page: 1, limit: 10, search: '50%_\\' });

      const match = { contains: '50\\%\\_\\\\', mode: 'insensitive' };
      expect(prisma.product.count).toHaveBeenCalledWith({
        where: { status: true, OR: [{ name: match }, { description: match }] },
      });
    });

    it.each([
      ['newest', [{ createdAt: 'desc' }, { id: 'desc' }]],
      ['price_asc', [{ price: 'asc' }, { id: 'asc' }]],
      ['price_desc', [{ price: 'desc' }, { id: 'desc' }]],
    ] as const)('sorts by %s with id as tiebreaker', async (sort, orderBy) => {
      const { sut, prisma } = makeSut();
      prisma.product.findMany.mockResolvedValueOnce([]);
      prisma.product.count.mockResolvedValueOnce(0);

      await sut.loadAll({ page: 1, limit: 10, sort });

      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy }),
      );
    });
  });

  describe('loadOne', () => {
    it('returns the product', async () => {
      const { sut, prisma } = makeSut();
      prisma.product.findUnique.mockResolvedValueOnce(product);

      await expect(sut.loadOne(1)).resolves.toEqual(product);
    });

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
