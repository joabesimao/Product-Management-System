import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../infra/db/prisma/prisma-service';
import { StockChangedError } from '../../../shared/errors';
import { PrismaProductRepository } from './prisma-product.repository';

const product = {
  id: 1,
  name: 'any_name',
  description: 'any_description',
  price: 19.9,
  stock: 10,
  category: 'any_category',
  status: true,
};

const record = {
  ...product,
  price: new Prisma.Decimal('19.90'),
  images: [{ id: 7, fileKey: 'any_key' }],
};

const loaded = {
  ...product,
  images: [
    {
      id: 7,
      thumb: '/images/any_key-400.webp',
      full: '/images/any_key-1200.webp',
    },
  ],
};

const include = {
  images: {
    select: { id: true, fileKey: true },
    orderBy: [{ position: 'asc' }, { id: 'asc' }],
  },
};

const makeSut = () => {
  const tx = {
    $queryRaw: jest.fn(),
    product: {
      delete: jest.fn(),
      updateMany: jest.fn(),
      findUnique: jest.fn(),
    },
    productImage: { findMany: jest.fn() },
  };
  const prisma = {
    $transaction: jest.fn((run: (client: typeof tx) => unknown) => run(tx)),
    product: {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      groupBy: jest.fn(),
    },
  };
  const sut = new PrismaProductRepository(prisma as unknown as PrismaService);
  return { sut, prisma, tx };
};

describe('PrismaProductRepository', () => {
  describe('add', () => {
    it('creates the product with the model fields only', async () => {
      const { sut, prisma } = makeSut();
      prisma.product.create.mockResolvedValueOnce(record);
      const data = {
        name: product.name,
        description: product.description,
        price: product.price,
        stock: product.stock,
        category: product.category,
        status: product.status,
      };

      await expect(sut.add(product)).resolves.toEqual(loaded);
      expect(prisma.product.create).toHaveBeenCalledWith({ data, include });
    });
  });

  describe('loadAll', () => {
    it('returns the requested slice in a stable order and the total', async () => {
      const { sut, prisma } = makeSut();
      prisma.product.findMany.mockResolvedValueOnce([record]);
      prisma.product.count.mockResolvedValueOnce(21);

      await expect(sut.loadAll({ page: 3, limit: 10 })).resolves.toEqual({
        items: [loaded],
        total: 21,
      });
      expect(prisma.product.findMany).toHaveBeenCalledWith({
        where: { status: true },
        orderBy: { id: 'asc' },
        skip: 20,
        take: 10,
        include,
      });
    });

    it('applies the same filters to the items and the total', async () => {
      const { sut, prisma } = makeSut();
      prisma.product.findMany.mockResolvedValueOnce([record]);
      prisma.product.count.mockResolvedValueOnce(1);

      await sut.loadAll({
        page: 1,
        limit: 10,
        category: 'any_category',
        search: 'Açaí',
      });

      const where = {
        category: 'any_category',
        status: true,
        AND: [{ searchText: { contains: 'acai' } }],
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

      expect(prisma.product.count).toHaveBeenCalledWith({
        where: {
          status: true,
          AND: [{ searchText: { contains: '50\\%\\_\\\\' } }],
        },
      });
    });

    it('requires every word of the search', async () => {
      const { sut, prisma } = makeSut();
      prisma.product.findMany.mockResolvedValueOnce([]);
      prisma.product.count.mockResolvedValueOnce(0);

      await sut.loadAll({ page: 1, limit: 10, search: '  Café   100% ' });

      expect(prisma.product.count).toHaveBeenCalledWith({
        where: {
          status: true,
          AND: [
            { searchText: { contains: 'cafe' } },
            { searchText: { contains: '100\\%' } },
          ],
        },
      });
    });

    it.each([
      [{ minPrice: 0 }, { price: { gte: 0 } }],
      [{ maxPrice: 0 }, { price: { lte: 0 } }],
      [{ minPrice: 5, maxPrice: 10 }, { price: { gte: 5, lte: 10 } }],
      [{ inStock: true }, { stock: { gt: 0 } }],
      [{ inStock: false }, {}],
    ])('filters by %j', async (filters, expected) => {
      const { sut, prisma } = makeSut();
      prisma.product.findMany.mockResolvedValueOnce([]);
      prisma.product.count.mockResolvedValueOnce(0);

      await sut.loadAll({ page: 1, limit: 10, ...filters });

      expect(prisma.product.count).toHaveBeenCalledWith({
        where: { status: true, ...expected },
      });
    });

    it.each([
      ['newest', [{ createdAt: 'desc' }, { id: 'desc' }]],
      ['price_asc', [{ price: 'asc' }, { id: 'asc' }]],
      ['price_desc', [{ price: 'desc' }, { id: 'desc' }]],
      ['name_asc', [{ searchText: 'asc' }, { id: 'asc' }]],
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

  describe('loadCategories', () => {
    it('summarizes the filtered products by category', async () => {
      const { sut, prisma } = makeSut();
      prisma.product.groupBy.mockResolvedValueOnce([
        {
          category: 'any_category',
          _count: 2,
          _min: { price: new Prisma.Decimal('19.90') },
        },
      ]);

      await expect(
        sut.loadCategories({ search: 'Açaí', inStock: true }),
      ).resolves.toEqual([{ name: 'any_category', total: 2, minPrice: 19.9 }]);
      expect(prisma.product.groupBy).toHaveBeenCalledWith({
        by: ['category'],
        where: {
          status: true,
          AND: [{ searchText: { contains: 'acai' } }],
          stock: { gt: 0 },
        },
        _count: true,
        _min: { price: true },
      });
    });
  });

  describe('loadOne', () => {
    it('returns the product', async () => {
      const { sut, prisma } = makeSut();
      prisma.product.findUnique.mockResolvedValueOnce(record);

      await expect(sut.loadOne(1)).resolves.toEqual(loaded);
      expect(prisma.product.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include,
      });
    });

    it('returns null when the product does not exist', async () => {
      const { sut, prisma } = makeSut();
      prisma.product.findUnique.mockResolvedValueOnce(null);

      await expect(sut.loadOne(1)).resolves.toBeNull();
    });
  });

  describe('update', () => {
    it('returns the updated product', async () => {
      const { sut, tx } = makeSut();
      tx.product.updateMany.mockResolvedValueOnce({ count: 1 });
      tx.product.findUnique.mockResolvedValueOnce(record);

      await expect(sut.update(1, { stock: 10 }, 4)).resolves.toEqual(loaded);
      expect(tx.product.updateMany).toHaveBeenCalledWith({
        where: { id: 1, stock: 4 },
        data: { stock: 10 },
      });
      expect(tx.product.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include,
      });
    });

    it('rejects the change when the stock is not the expected one', async () => {
      const { sut, tx } = makeSut();
      tx.product.updateMany.mockResolvedValueOnce({ count: 0 });
      tx.product.findUnique.mockResolvedValueOnce(record);

      await expect(sut.update(1, { stock: 10 }, 4)).rejects.toThrow(
        StockChangedError,
      );
    });

    it('returns null when the product does not exist', async () => {
      const { sut, tx } = makeSut();
      tx.product.updateMany.mockResolvedValueOnce({ count: 0 });
      tx.product.findUnique.mockResolvedValueOnce(null);

      await expect(sut.update(1, { stock: 10 }, 4)).resolves.toBeNull();
    });
  });

  describe('delete', () => {
    it('locks the product and returns the keys of its images', async () => {
      const { sut, tx } = makeSut();
      tx.$queryRaw.mockResolvedValueOnce([{ id: 1 }]);
      tx.productImage.findMany.mockResolvedValueOnce([
        { id: 7, fileKey: 'any_key' },
        { id: 8, fileKey: 'other_key' },
      ]);

      await expect(sut.delete(1)).resolves.toEqual(['any_key', 'other_key']);
      expect(tx.product.delete).toHaveBeenCalledWith({
        where: { id: 1 },
        select: { id: true },
      });
    });

    it('returns null when the product does not exist', async () => {
      const { sut, tx } = makeSut();
      tx.$queryRaw.mockResolvedValueOnce([]);

      await expect(sut.delete(1)).resolves.toBeNull();
      expect(tx.product.delete).not.toHaveBeenCalled();
    });

    it('rethrows other errors', async () => {
      const { sut, tx } = makeSut();
      tx.$queryRaw.mockRejectedValueOnce(new Error('db down'));

      await expect(sut.delete(1)).rejects.toThrow('db down');
    });
  });
});
