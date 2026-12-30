import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../infra/db/prisma/prisma-service';
import {
  EmptyCartError,
  InvalidOrderStatusError,
  PendingOrderLimitError,
  UnavailableItemsError,
} from '../../../shared/errors';
import type { CustomerOrder, Order } from '../domain/order';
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
      count: jest.fn().mockResolvedValue(0),
      create: jest.fn().mockResolvedValue({
        id: 10,
        accountId: 1,
        status: 'PENDING',
        total: new Prisma.Decimal('59.70'),
        createdAt,
        updatedAt: createdAt,
        payments: [],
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
      payment: null,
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

  it('reads no product when the account has too many unpaid orders', async () => {
    const { sut, tx } = makeSut([row]);
    tx.order.count.mockResolvedValue(3);

    await expect(sut.createFromCart(1)).rejects.toThrow(PendingOrderLimitError);
    expect(tx.order.count).toHaveBeenCalledWith({
      where: { accountId: 1, status: 'PENDING' },
    });
    expect(tx.$queryRaw).toHaveBeenCalledTimes(1);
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
      payments: [
        {
          id: 5,
          orderId: 10,
          method: 'PIX',
          status: 'APPROVED',
          amount: new Prisma.Decimal('19.90'),
          code: 'any_code',
          createdAt,
          updatedAt: createdAt,
        },
      ],
    };
    const payment = {
      id: 5,
      method: 'PIX',
      status: 'APPROVED',
      amount: 19.9,
      code: 'any_code',
      createdAt,
    };
    const account = { id: 1, name: 'any_name', email: 'any@mail.com' };
    const order = {
      id: 10,
      status: 'PAID',
      items: [],
      total: 19.9,
      payment,
      createdAt,
    };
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

    it('loads the ids of old pending orders in batches', async () => {
      const { sut, orders } = makeQuerySut();
      orders.findMany.mockResolvedValueOnce([{ id: 8 }, { id: 9 }]);

      await expect(sut.loadPendingIds(createdAt, 7, 2)).resolves.toEqual([
        8, 9,
      ]);
      expect(orders.findMany).toHaveBeenCalledWith({
        where: {
          status: 'PENDING',
          createdAt: { lt: createdAt },
          id: { gt: 7 },
        },
        orderBy: { id: 'asc' },
        take: 2,
        select: { id: true },
      });
    });

    it('returns null when the order does not exist', async () => {
      const { sut, orders } = makeQuerySut();
      orders.findUnique.mockResolvedValue(null);

      await expect(sut.loadOneByAccount(1, 10)).resolves.toBeNull();
      await expect(sut.loadOne(10)).resolves.toBeNull();
    });
  });

  describe('status changes', () => {
    const makeStatusSut = (count: number, current: object | null = null) => {
      const tx = {
        order: {
          updateMany: jest.fn().mockResolvedValue({ count }),
          findUnique: jest.fn().mockResolvedValue(current),
        },
        orderItem: {
          findMany: jest.fn().mockResolvedValue([
            { productId: 2, quantity: 3 },
            { productId: 5, quantity: 1 },
          ]),
        },
        product: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
        payment: { updateMany: jest.fn() },
      };
      const sut = new PrismaOrderRepository({
        $transaction: (run: (client: typeof tx) => unknown) => run(tx),
      } as unknown as PrismaService);
      const order: Order = {
        id: 10,
        status: 'CANCELLED',
        items: [],
        total: 1,
        payment: null,
        createdAt,
      };
      const customerOrder: CustomerOrder = {
        ...order,
        customer: { id: 1, name: 'any_name', email: 'any@mail.com' },
      };
      const loadOne = jest
        .spyOn(sut, 'loadOne')
        .mockResolvedValue(customerOrder);
      const loadOneByAccount = jest
        .spyOn(sut, 'loadOneByAccount')
        .mockResolvedValue(order);
      return { sut, tx, order, customerOrder, loadOne, loadOneByAccount };
    };

    it.each([
      ['PAID', ['PENDING']],
      ['SHIPPED', ['PAID']],
      ['DELIVERED', ['SHIPPED']],
    ] as const)(
      'changes to %s only from %j and keeps the stock',
      async (status, origins) => {
        const { sut, tx, loadOne, customerOrder } = makeStatusSut(1);

        await expect(sut.changeStatus(10, status)).resolves.toBe(customerOrder);

        expect(tx.order.updateMany).toHaveBeenCalledWith({
          where: { id: 10, status: { in: origins } },
          data: { status },
        });
        expect(tx.product.updateMany).not.toHaveBeenCalled();
        expect(loadOne).toHaveBeenCalledWith(10);
      },
    );

    it('lets an admin cancel a pending or paid order and returns the stock', async () => {
      const { sut, tx } = makeStatusSut(1);

      await sut.changeStatus(10, 'CANCELLED');

      expect(tx.order.updateMany).toHaveBeenCalledWith({
        where: { id: 10, status: { in: ['PENDING', 'PAID'] } },
        data: { status: 'CANCELLED' },
      });
      expect(tx.orderItem.findMany).toHaveBeenCalledWith({
        where: { orderId: 10, productId: { not: null } },
        orderBy: { productId: 'asc' },
        select: { productId: true, quantity: true },
      });
      expect(tx.product.updateMany.mock.calls).toEqual([
        [{ where: { id: 2 }, data: { stock: { increment: 3 } } }],
        [{ where: { id: 5 }, data: { stock: { increment: 1 } } }],
      ]);
    });

    it('cancels open payments and refunds the approved one on cancellation', async () => {
      const { sut, tx } = makeStatusSut(1);

      await sut.changeStatus(10, 'CANCELLED');

      expect(tx.payment.updateMany.mock.calls).toEqual([
        [
          {
            where: { orderId: 10, status: 'PENDING' },
            data: { status: 'CANCELLED' },
          },
        ],
        [
          {
            where: { orderId: 10, status: 'APPROVED' },
            data: { status: 'REFUNDED' },
          },
        ],
      ]);
    });

    it.each([
      ['PAID', 1],
      ['SHIPPED', 0],
    ] as const)(
      'closes the open payments when it becomes %s: %i update',
      async (status, times) => {
        const { sut, tx } = makeStatusSut(1);

        await sut.changeStatus(10, status);

        expect(tx.payment.updateMany).toHaveBeenCalledTimes(times);
      },
    );

    it('lets a customer cancel only their own pending order', async () => {
      const { sut, tx, loadOneByAccount, order } = makeStatusSut(1);

      await expect(sut.cancelByAccount(1, 10)).resolves.toBe(order);

      expect(tx.order.updateMany).toHaveBeenCalledWith({
        where: { id: 10, accountId: 1, status: { in: ['PENDING'] } },
        data: { status: 'CANCELLED' },
      });
      expect(tx.product.updateMany).toHaveBeenCalledTimes(2);
      expect(loadOneByAccount).toHaveBeenCalledWith(1, 10);
    });

    it('expires a pending order and returns the stock', async () => {
      const { sut, tx } = makeStatusSut(1);

      await expect(sut.expire(10)).resolves.toBe(true);

      expect(tx.order.updateMany).toHaveBeenCalledWith({
        where: { id: 10, status: { in: ['PENDING'] } },
        data: { status: 'CANCELLED' },
      });
      expect(tx.product.updateMany).toHaveBeenCalledTimes(2);
    });

    it('does not expire an order that was just paid', async () => {
      const { sut, tx } = makeStatusSut(0, { status: 'PAID' });

      await expect(sut.expire(10)).resolves.toBe(false);
      expect(tx.product.updateMany).not.toHaveBeenCalled();
    });

    it('rejects a change that is not allowed and keeps the stock', async () => {
      const { sut, tx } = makeStatusSut(0, { status: 'CANCELLED' });

      await expect(sut.changeStatus(10, 'CANCELLED')).rejects.toThrow(
        InvalidOrderStatusError,
      );
      expect(tx.product.updateMany).not.toHaveBeenCalled();
    });

    it('returns null when the order does not exist for the account', async () => {
      const { sut, tx } = makeStatusSut(0);

      await expect(sut.cancelByAccount(1, 10)).resolves.toBeNull();
      expect(tx.order.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 10, accountId: 1 } }),
      );
      expect(tx.product.updateMany).not.toHaveBeenCalled();
    });
  });
});
