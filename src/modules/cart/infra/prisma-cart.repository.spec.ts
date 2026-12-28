import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../infra/db/prisma/prisma-service';
import { PrismaCartRepository } from './prisma-cart.repository';

const makeSut = () => {
  const cartItem = {
    findMany: jest.fn(),
    upsert: jest.fn(),
    deleteMany: jest.fn(),
  };
  const sut = new PrismaCartRepository({
    cartItem,
  } as unknown as PrismaService);
  return { sut, cartItem };
};

describe('PrismaCartRepository', () => {
  it('loads only the items of the account, oldest first', async () => {
    const { sut, cartItem } = makeSut();
    cartItem.findMany.mockResolvedValueOnce([
      {
        productId: 2,
        quantity: 3,
        product: {
          name: 'any_name',
          price: new Prisma.Decimal('19.90'),
          stock: 5,
          status: false,
          images: [{ id: 7, fileKey: 'any_key' }],
        },
      },
      {
        productId: 3,
        quantity: 1,
        product: {
          name: 'other_name',
          price: new Prisma.Decimal('1.00'),
          stock: 1,
          status: true,
          images: [],
        },
      },
    ]);

    await expect(sut.load(1)).resolves.toEqual([
      {
        productId: 2,
        name: 'any_name',
        price: 19.9,
        stock: 5,
        active: false,
        quantity: 3,
        image: {
          id: 7,
          thumb: '/images/any_key-400.webp',
          full: '/images/any_key-1200.webp',
        },
      },
      {
        productId: 3,
        name: 'other_name',
        price: 1,
        stock: 1,
        active: true,
        quantity: 1,
        image: null,
      },
    ]);
    expect(cartItem.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { accountId: 1 },
        orderBy: [{ createdAt: 'asc' }, { productId: 'asc' }],
      }),
    );
    expect(cartItem.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({
          product: {
            select: expect.objectContaining({
              images: {
                select: { id: true, fileKey: true },
                orderBy: [{ position: 'asc' }, { id: 'asc' }],
                take: 1,
              },
            }) as unknown,
          },
        }) as unknown,
      }),
    );
  });

  it('creates the item or replaces its quantity', async () => {
    const { sut, cartItem } = makeSut();

    await expect(sut.setItem(1, 2, 3)).resolves.toBe(true);
    expect(cartItem.upsert).toHaveBeenCalledWith({
      where: { accountId_productId: { accountId: 1, productId: 2 } },
      create: { accountId: 1, productId: 2, quantity: 3 },
      update: { quantity: 3 },
    });
  });

  it('returns false when the product no longer exists', async () => {
    const { sut, cartItem } = makeSut();
    cartItem.upsert.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError('Foreign key violation', {
        code: 'P2003',
        clientVersion: 'test',
      }),
    );

    await expect(sut.setItem(1, 2, 3)).resolves.toBe(false);
  });

  it('rethrows other errors', async () => {
    const { sut, cartItem } = makeSut();
    cartItem.upsert.mockRejectedValueOnce(new Error('db down'));

    await expect(sut.setItem(1, 2, 3)).rejects.toThrow('db down');
  });

  it.each([
    [1, true],
    [0, false],
  ])('reports whether an item was removed (%d)', async (count, removed) => {
    const { sut, cartItem } = makeSut();
    cartItem.deleteMany.mockResolvedValueOnce({ count });

    await expect(sut.removeItem(1, 2)).resolves.toBe(removed);
    expect(cartItem.deleteMany).toHaveBeenCalledWith({
      where: { accountId: 1, productId: 2 },
    });
  });
});
