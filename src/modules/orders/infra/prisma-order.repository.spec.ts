import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../infra/db/prisma/prisma-service';
import { EmptyCartError, UnavailableItemsError } from '../../../shared/errors';
import { PrismaOrderRepository } from './prisma-order.repository';

const row = {
  productId: 2,
  name: 'any_name',
  price: new Prisma.Decimal('19.90'),
  stock: 5,
  active: true,
};
const quantities = [{ productId: 2, quantity: 3 }];
const createdAt = new Date('2026-12-27T12:00:00.000Z');

const makeSut = (products: object[], quantityRows: object[] = quantities) => {
  const tx = {
    $queryRaw: jest
      .fn()
      .mockResolvedValueOnce([{ id: 1 }])
      .mockResolvedValueOnce(products)
      .mockResolvedValueOnce(quantityRows),
    product: { update: jest.fn() },
    cartItem: { deleteMany: jest.fn() },
    order: {
      create: jest.fn().mockResolvedValue({
        id: 10,
        accountId: 1,
        status: 'PENDING',
        total: new Prisma.Decimal('59.70'),
        createdAt,
        updatedAt: createdAt,
        items: [
          {
            id: 20,
            orderId: 10,
            productId: 2,
            name: 'any_name',
            price: new Prisma.Decimal('19.90'),
            quantity: 3,
          },
        ],
      }),
    },
  };
  const prisma = {
    $transaction: jest.fn((run: (client: typeof tx) => unknown) => run(tx)),
  };
  const sut = new PrismaOrderRepository(prisma as unknown as PrismaService);
  return { sut, tx };
};

describe('PrismaOrderRepository', () => {
  it('creates the order, takes the stock and removes the ordered items', async () => {
    const { sut, tx } = makeSut([row]);

    await expect(sut.createFromCart(1)).resolves.toEqual({
      id: 10,
      status: 'PENDING',
      items: [
        {
          productId: 2,
          name: 'any_name',
          price: 19.9,
          quantity: 3,
          subtotal: 59.7,
        },
      ],
      total: 59.7,
      createdAt,
    });
    expect(tx.product.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 2 },
        data: { stock: { decrement: 3 } },
      }),
    );
    expect(tx.cartItem.deleteMany).toHaveBeenCalledWith({
      where: { accountId: 1, productId: { in: [2] } },
    });
    expect(tx.order.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          accountId: 1,
          total: 59.7,
          items: {
            createMany: {
              data: [
                { productId: 2, name: 'any_name', price: 19.9, quantity: 3 },
              ],
            },
          },
        },
      }),
    );
  });

  it.each([
    ['an empty cart', [], [], EmptyCartError],
    ['an item removed while waiting', [row], [], EmptyCartError],
    [
      'an unavailable item',
      [{ ...row, stock: 2 }],
      quantities,
      UnavailableItemsError,
    ],
  ])('writes nothing for %s', async (_, products, quantityRows, error) => {
    const { sut, tx } = makeSut(products, quantityRows);

    await expect(sut.createFromCart(1)).rejects.toThrow(error);
    expect(tx.product.update).not.toHaveBeenCalled();
    expect(tx.cartItem.deleteMany).not.toHaveBeenCalled();
    expect(tx.order.create).not.toHaveBeenCalled();
  });

  describe('queries', () => {
    const record = {
      id: 10,
      accountId: 1,
      status: 'PAID',
      total: new Prisma.Decimal('19.90'),
      createdAt,
      updatedAt: createdAt,
      items: [],
    };
    const account = { id: 1, name: 'any_name', email: 'any@mail.com' };
    const order = { id: 10, status: 'PAID', items: [], total: 19.9, createdAt };
    const query = { page: 3, limit: 10, status: 'PAID' } as const;
    const page = { orderBy: { id: 'desc' }, skip: 20, take: 10 };

    const makeQuerySut = () => {
      const orders = {
        findMany: jest.fn(),
        count: jest.fn().mockResolvedValue(21),
        findUnique: jest.fn(),
      };
      const sut = new PrismaOrderRepository({
        order: orders,
      } as unknown as PrismaService);
      return { sut, orders };
    };

    it('lists the orders of one account, newest first', async () => {
      const { sut, orders } = makeQuerySut();
      orders.findMany.mockResolvedValueOnce([record]);

      await expect(sut.loadByAccount(1, query)).resolves.toEqual({
        items: [order],
        total: 21,
      });
      const where = { accountId: 1, status: 'PAID' };
      expect(orders.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where, ...page }),
      );
      expect(orders.count).toHaveBeenCalledWith({ where });
    });

    it('lists the orders of every account with the customer', async () => {
      const { sut, orders } = makeQuerySut();
      orders.findMany.mockResolvedValueOnce([{ ...record, account }]);

      await expect(sut.loadAll(query)).resolves.toEqual({
        items: [{ ...order, customer: account }],
        total: 21,
      });
      const where = { status: 'PAID' };
      expect(orders.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where, ...page }),
      );
      expect(orders.count).toHaveBeenCalledWith({ where });
    });

    it('searches an order only within the account', async () => {
      const { sut, orders } = makeQuerySut();
      orders.findUnique.mockResolvedValueOnce(record);

      await expect(sut.loadOneByAccount(1, 10)).resolves.toEqual(order);
      expect(orders.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 10, accountId: 1 } }),
      );
    });

    it('returns any order with the customer', async () => {
      const { sut, orders } = makeQuerySut();
      orders.findUnique.mockResolvedValueOnce({ ...record, account });

      await expect(sut.loadOne(10)).resolves.toEqual({
        ...order,
        customer: account,
      });
    });

    it('returns null when the order does not exist', async () => {
      const { sut, orders } = makeQuerySut();
      orders.findUnique.mockResolvedValue(null);

      await expect(sut.loadOneByAccount(1, 10)).resolves.toBeNull();
      await expect(sut.loadOne(10)).resolves.toBeNull();
    });
  });
});
