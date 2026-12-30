import { randomUUID } from 'node:crypto';
import { PrismaService } from '../src/infra/db/prisma/prisma-service';
import { PrismaCartRepository } from '../src/modules/cart/infra/prisma-cart.repository';
import { DbExpireOrders } from '../src/modules/orders/application/db-expire-orders';
import {
  MAX_PENDING_ORDERS,
  OrderStatus,
} from '../src/modules/orders/domain/order';
import { PrismaOrderRepository } from '../src/modules/orders/infra/prisma-order.repository';
import { PrismaPaymentRepository } from '../src/modules/orders/infra/prisma-payment.repository';
import { PrismaProductRepository } from '../src/modules/products/infra/prisma-product.repository';
import {
  EmptyCartError,
  InvalidOrderStatusError,
  PendingOrderLimitError,
  StockChangedError,
  UnavailableItemsError,
} from '../src/shared/errors';
import {
  lockAccount,
  lockOrder,
  lockProduct,
  runQueuedBehind,
} from './lock-queue';

const BUYERS = 8;
const CLICKS = 5;

const prisma = new PrismaService();
const control = new PrismaService();
const otherInstance = new PrismaService();
const carts = new PrismaCartRepository(prisma);
const orders = new PrismaOrderRepository(prisma);
const products = new PrismaProductRepository(prisma);
const payments = new PrismaPaymentRepository(prisma);

const createAccounts = (count: number) =>
  prisma.account.createManyAndReturn({
    data: Array.from({ length: count }, (_, index) => ({
      name: 'Buyer',
      email: `buyer-${index}-${randomUUID()}@example.com`,
      password: 'hash',
    })),
  });

const createAccount = async () => (await createAccounts(1))[0];

const createProduct = (stock: number) =>
  prisma.product.create({
    data: {
      name: 'Product',
      description: 'A product',
      price: 10,
      stock,
      category: 'test',
      status: true,
    },
  });

const stockOf = async (id: number) =>
  (await prisma.product.findUniqueOrThrow({ where: { id } })).stock;

const statusOf = async (id: number) =>
  (await prisma.order.findUniqueOrThrow({ where: { id } })).status;

const buy = async (accountId: number, productId: number, quantity: number) => {
  await carts.setItem(accountId, productId, quantity);
  return orders.createFromCart(accountId);
};

const succeeded = (results: PromiseSettledResult<unknown>[]) =>
  results.filter(({ status }) => status === 'fulfilled');

const errorsOf = (results: PromiseSettledResult<unknown>[]) =>
  results.flatMap((result): unknown[] =>
    result.status === 'rejected' ? [result.reason] : [],
  );

const expectSingleWinner = (
  results: PromiseSettledResult<unknown>[],
  loserError: new (...args: never[]) => Error,
) => {
  expect(succeeded(results)).toHaveLength(1);
  const errors = errorsOf(results);
  expect(errors).toHaveLength(results.length - 1);
  for (const error of errors) {
    expect(error).toBeInstanceOf(loserError);
  }
};

const paymentStatusOf = async (id: number) =>
  (await prisma.payment.findUniqueOrThrow({ where: { id } })).status;

const openPix = async () => {
  const account = await createAccount();
  const product = await createProduct(10);
  const order = await buy(account.id, product.id, 4);
  const payment = await payments.open(account.id, order.id, 'PIX');
  if (!payment) throw new Error('The payment was not opened');
  const approve = () =>
    payments.settle(account.id, order.id, payment.id, 'APPROVED');
  return { account, product, order, payment, approve };
};

const HOUR = 60 * 60 * 1000;
const deadline = () => new Date(Date.now() - 24 * HOUR);

const makeOld = (...ids: number[]) =>
  prisma.order.updateMany({
    where: { id: { in: ids } },
    data: { createdAt: new Date(Date.now() - 25 * HOUR) },
  });

describe('Orders under concurrency', () => {
  describe('expiration', () => {
    test('Should expire only the old pending orders and return their stock', async () => {
      const old = await openPix();
      const paid = await openPix();
      const recent = await openPix();
      await paid.approve();
      await makeOld(old.order.id, paid.order.id);

      await expect(new DbExpireOrders(orders).expire(deadline())).resolves.toBe(
        1,
      );

      expect(await statusOf(old.order.id)).toBe(OrderStatus.CANCELLED);
      expect(await paymentStatusOf(old.payment.id)).toBe('CANCELLED');
      expect(await stockOf(old.product.id)).toBe(10);
      expect(await statusOf(paid.order.id)).toBe(OrderStatus.PAID);
      expect(await stockOf(paid.product.id)).toBe(6);
      expect(await statusOf(recent.order.id)).toBe(OrderStatus.PENDING);
      expect(await stockOf(recent.product.id)).toBe(6);
    });

    test('Should refund a payment that arrives right after the expiration', async () => {
      const { product, order, payment, approve } = await openPix();

      const results = await runQueuedBehind(control, lockOrder(order.id), [
        () => orders.expire(order.id),
        approve,
      ]);

      expect(errorsOf(results)).toEqual([]);
      expect(results[0]).toMatchObject({ value: true });
      expect(await statusOf(order.id)).toBe(OrderStatus.CANCELLED);
      expect(await paymentStatusOf(payment.id)).toBe('REFUNDED');
      expect(await stockOf(product.id)).toBe(10);
    });

    test('Should not expire an order paid at the last moment', async () => {
      const { product, order, payment, approve } = await openPix();

      const results = await runQueuedBehind(control, lockOrder(order.id), [
        approve,
        () => orders.expire(order.id),
      ]);

      expect(errorsOf(results)).toEqual([]);
      expect(results[1]).toMatchObject({ value: false });
      expect(await statusOf(order.id)).toBe(OrderStatus.PAID);
      expect(await paymentStatusOf(payment.id)).toBe('APPROVED');
      expect(await stockOf(product.id)).toBe(6);
    });

    test('Should expire each order once when two instances run together', async () => {
      // More than one batch of 100.
      const total = 120;
      const account = await createAccount();
      const product = await createProduct(0);
      const placed = await prisma.order.createManyAndReturn({
        data: Array.from({ length: total }, () => ({
          accountId: account.id,
          total: 20,
          createdAt: new Date(Date.now() - 25 * HOUR),
        })),
      });
      await prisma.orderItem.createMany({
        data: placed.map(({ id }) => ({
          orderId: id,
          productId: product.id,
          name: 'Product',
          price: 10,
          quantity: 2,
        })),
      });
      const instances = [orders, new PrismaOrderRepository(otherInstance)].map(
        (repository) => new DbExpireOrders(repository),
      );
      const counts: number[] = [];

      // Both load the same ids and wait for the first order.
      const results = await runQueuedBehind(
        control,
        lockOrder(placed[0].id),
        instances.map((instance) => async () => {
          counts.push(await instance.expire(deadline()));
        }),
      );

      expect(errorsOf(results)).toEqual([]);
      expect(counts).toHaveLength(2);
      expect(counts[0] + counts[1]).toBe(total);
      expect(await stockOf(product.id)).toBe(total * 2);
      expect(
        await prisma.order.count({ where: { status: OrderStatus.CANCELLED } }),
      ).toBe(total);
    });
  });

  describe('pending order limit', () => {
    const fillLimit = async (accountId: number, productId: number) => {
      const ids: number[] = [];
      for (let count = 0; count < MAX_PENDING_ORDERS; count++) {
        ids.push((await buy(accountId, productId, 1)).id);
      }
      return ids;
    };

    test('Should keep the cart and the stock when the account is at the limit', async () => {
      const [account, other] = await createAccounts(2);
      const product = await createProduct(10);
      await fillLimit(account.id, product.id);

      await expect(buy(account.id, product.id, 2)).rejects.toThrow(
        PendingOrderLimitError,
      );

      expect(await carts.load(account.id)).toMatchObject([{ quantity: 2 }]);
      expect(await stockOf(product.id)).toBe(10 - MAX_PENDING_ORDERS);
      await expect(buy(other.id, product.id, 1)).resolves.toMatchObject({
        status: OrderStatus.PENDING,
      });
    });

    test('Should accept a new order after one of them expires', async () => {
      const account = await createAccount();
      const product = await createProduct(10);
      const [oldest] = await fillLimit(account.id, product.id);
      await makeOld(oldest);

      await new DbExpireOrders(orders).expire(deadline());

      await expect(buy(account.id, product.id, 1)).resolves.toMatchObject({
        status: OrderStatus.PENDING,
      });
      expect(await stockOf(product.id)).toBe(10 - MAX_PENDING_ORDERS);
    });

    test('Should not pass the limit with simultaneous requests', async () => {
      const account = await createAccount();
      const product = await createProduct(10);
      const [first] = await fillLimit(account.id, product.id);
      await orders.cancelByAccount(account.id, first);
      await carts.setItem(account.id, product.id, 1);

      const results = await runQueuedBehind(
        control,
        lockAccount(account.id),
        Array.from(
          { length: 3 },
          () => () => orders.createFromCart(account.id),
        ),
      );

      expectSingleWinner(results, PendingOrderLimitError);
      expect(await stockOf(product.id)).toBe(10 - MAX_PENDING_ORDERS);
    });
  });

  describe('payments', () => {
    test('Should refund a payment that arrives after the cancellation', async () => {
      const { account, product, order, payment, approve } = await openPix();

      const results = await runQueuedBehind(control, lockOrder(order.id), [
        () => orders.cancelByAccount(account.id, order.id),
        approve,
      ]);

      expect(errorsOf(results)).toEqual([]);
      expect(await statusOf(order.id)).toBe(OrderStatus.CANCELLED);
      expect(await paymentStatusOf(payment.id)).toBe('REFUNDED');
      expect(await stockOf(product.id)).toBe(10);
    });

    test('Should keep the order paid when the payment comes first', async () => {
      const { account, product, order, payment, approve } = await openPix();

      const results = await runQueuedBehind(control, lockOrder(order.id), [
        approve,
        () => orders.cancelByAccount(account.id, order.id),
      ]);

      expectSingleWinner(results, InvalidOrderStatusError);
      expect(await statusOf(order.id)).toBe(OrderStatus.PAID);
      expect(await paymentStatusOf(payment.id)).toBe('APPROVED');
      expect(await stockOf(product.id)).toBe(6);
    });

    test('Should approve only one of two payments of the same order', async () => {
      const { account, order, payment, approve } = await openPix();
      const second = await payments.open(account.id, order.id, 'BOLETO');
      if (!second) throw new Error('The payment was not opened');

      const results = await runQueuedBehind(control, lockOrder(order.id), [
        () => payments.settle(account.id, order.id, second.id, 'APPROVED'),
        approve,
        approve,
      ]);

      expect(errorsOf(results)).toEqual([]);
      expect(await statusOf(order.id)).toBe(OrderStatus.PAID);
      expect(await paymentStatusOf(second.id)).toBe('APPROVED');
      expect(await paymentStatusOf(payment.id)).toBe('REFUNDED');
    });

    test('Should refund the payment when a paid order is cancelled', async () => {
      const { order, payment, product, approve } = await openPix();
      await approve();

      const cancelled = await orders.changeStatus(
        order.id,
        OrderStatus.CANCELLED,
      );

      expect(cancelled?.payment).toMatchObject({
        id: payment.id,
        amount: 40,
        status: 'REFUNDED',
      });
      expect(await stockOf(product.id)).toBe(10);
    });

    test('Should not open or settle a payment for another account', async () => {
      const { order, payment } = await openPix();

      await expect(payments.open(999, order.id, 'PIX')).resolves.toBeNull();
      await expect(
        payments.settle(999, order.id, payment.id, 'APPROVED'),
      ).resolves.toBeNull();
      expect(await paymentStatusOf(payment.id)).toBe('PENDING');
    });

    test('Should not open a payment for a paid order', async () => {
      const { account, order, approve } = await openPix();
      await approve();

      await expect(payments.open(account.id, order.id, 'CARD')).rejects.toThrow(
        InvalidOrderStatusError,
      );
    });
  });

  describe('stock edits', () => {
    test('Should reject an edit based on the stock before a sale', async () => {
      const account = await createAccount();
      const product = await createProduct(10);
      await carts.setItem(account.id, product.id, 3);

      const results = await runQueuedBehind(control, lockProduct(product.id), [
        () => orders.createFromCart(account.id),
        () => products.update(product.id, { stock: 15 }, 10),
      ]);

      expect(errorsOf(results)).toEqual([expect.any(StockChangedError)]);
      expect(await stockOf(product.id)).toBe(7);
    });

    test('Should sell from the new stock when the edit comes first', async () => {
      const account = await createAccount();
      const product = await createProduct(10);
      await carts.setItem(account.id, product.id, 3);

      const results = await runQueuedBehind(control, lockProduct(product.id), [
        () => products.update(product.id, { stock: 15 }, 10),
        () => orders.createFromCart(account.id),
      ]);

      expect(errorsOf(results)).toEqual([]);
      expect(await stockOf(product.id)).toBe(12);
    });

    test('Should never store a negative stock', async () => {
      const product = await createProduct(1);

      await expect(
        prisma.product.update({
          where: { id: product.id },
          data: { stock: { decrement: 2 } },
        }),
      ).rejects.toThrow('Product_stock_check');
      expect(await stockOf(product.id)).toBe(1);
    });
  });

  beforeAll(async () => {
    await Promise.all([prisma.$connect(), control.$connect()]);
  });

  beforeEach(async () => {
    await prisma.$executeRaw`
      TRUNCATE "Payment", "OrderItem", "Order", "CartItem", "ProductImage", "Product",
        "Account"
      RESTART IDENTITY`;
  });

  afterAll(async () => {
    await Promise.all([
      prisma.$disconnect(),
      control.$disconnect(),
      otherInstance.$disconnect(),
    ]);
  });

  describe('placing orders', () => {
    test('Should sell the last unit only once', async () => {
      const accounts = await createAccounts(BUYERS);
      const product = await createProduct(1);
      for (const { id } of accounts) await carts.setItem(id, product.id, 1);

      const results = await runQueuedBehind(
        control,
        lockProduct(product.id),
        accounts.map(
          ({ id }) =>
            () =>
              orders.createFromCart(id),
        ),
      );

      expectSingleWinner(results, UnavailableItemsError);
      expect(await stockOf(product.id)).toBe(0);
      expect(await prisma.order.count()).toBe(1);
    });

    test('Should place a single order when the customer clicks repeatedly', async () => {
      const account = await createAccount();
      const product = await createProduct(100);
      await carts.setItem(account.id, product.id, 2);

      const results = await runQueuedBehind(
        control,
        lockProduct(product.id),
        Array.from(
          { length: CLICKS },
          () => () => orders.createFromCart(account.id),
        ),
      );

      expectSingleWinner(results, EmptyCartError);
      expect(await stockOf(product.id)).toBe(98);
      expect(await prisma.order.count()).toBe(1);
    });

    test('Should use the quantity changed while the order was waiting', async () => {
      const account = await createAccount();
      const product = await createProduct(100);
      await carts.setItem(account.id, product.id, 2);

      const [result] = await runQueuedBehind(
        control,
        lockProduct(product.id),
        [() => orders.createFromCart(account.id)],
        () => carts.setItem(account.id, product.id, 5),
      );

      expect(result).toMatchObject({
        status: 'fulfilled',
        value: { items: [{ quantity: 5 }], total: 50 },
      });
      expect(await stockOf(product.id)).toBe(95);
      expect(await carts.load(account.id)).toEqual([]);
    });

    test('Should not sell an item removed while the order was waiting', async () => {
      const account = await createAccount();
      const product = await createProduct(100);
      await carts.setItem(account.id, product.id, 2);

      const results = await runQueuedBehind(
        control,
        lockProduct(product.id),
        [() => orders.createFromCart(account.id)],
        () => carts.removeItem(account.id, product.id),
      );

      expect(errorsOf(results)).toEqual([expect.any(EmptyCartError)]);
      expect(await stockOf(product.id)).toBe(100);
      expect(await prisma.order.count()).toBe(0);
    });

    test('Should lock the products by id whatever the order they were added to the cart', async () => {
      const account = await createAccount();
      const first = await createProduct(10);
      const second = await createProduct(10);
      await carts.setItem(account.id, second.id, 1);
      await carts.setItem(account.id, first.id, 1);

      const results = await runQueuedBehind(
        control,
        lockProduct(first.id),
        [() => orders.createFromCart(account.id)],
        () => control.$queryRaw`${lockProduct(second.id)} NOWAIT`,
      );

      expect(errorsOf(results)).toEqual([]);
      expect(await stockOf(first.id)).toBe(9);
      expect(await stockOf(second.id)).toBe(9);
    });
  });

  describe('changing the status', () => {
    test('Should return the stock once when an order is cancelled repeatedly', async () => {
      const account = await createAccount();
      const product = await createProduct(10);
      const order = await buy(account.id, product.id, 4);

      const results = await runQueuedBehind(control, lockOrder(order.id), [
        () => orders.cancelByAccount(account.id, order.id),
        () => orders.changeStatus(order.id, OrderStatus.CANCELLED),
        () => orders.cancelByAccount(account.id, order.id),
        () => orders.changeStatus(order.id, OrderStatus.CANCELLED),
      ]);

      expectSingleWinner(results, InvalidOrderStatusError);
      expect(await statusOf(order.id)).toBe(OrderStatus.CANCELLED);
      expect(await stockOf(product.id)).toBe(10);
    });

    test.each([
      { first: 'payment', status: OrderStatus.PAID, stock: 6 },
      { first: 'cancellation', status: OrderStatus.CANCELLED, stock: 10 },
    ])(
      'Should keep only the $first when it comes first in a pay and cancel race',
      async ({ status, stock }) => {
        const account = await createAccount();
        const product = await createProduct(10);
        const order = await buy(account.id, product.id, 4);
        const pay = () => orders.changeStatus(order.id, OrderStatus.PAID);
        const cancel = () => orders.cancelByAccount(account.id, order.id);

        const results = await runQueuedBehind(
          control,
          lockOrder(order.id),
          status === OrderStatus.PAID ? [pay, cancel] : [cancel, pay],
        );

        expectSingleWinner(results, InvalidOrderStatusError);
        expect(await statusOf(order.id)).toBe(status);
        expect(await stockOf(product.id)).toBe(stock);
      },
    );

    test('Should keep the stock exact when cancellations and purchases overlap', async () => {
      const accounts = await createAccounts(BUYERS);
      const product = await createProduct(100);
      const placed: { accountId: number; orderId: number }[] = [];
      for (const { id } of accounts) {
        const order = await buy(id, product.id, 3);
        placed.push({ accountId: id, orderId: order.id });
        await carts.setItem(id, product.id, 2);
      }

      const results = await Promise.allSettled([
        ...placed.map(({ accountId, orderId }) =>
          orders.cancelByAccount(accountId, orderId),
        ),
        ...accounts.map(({ id }) => orders.createFromCart(id)),
      ]);

      expect(errorsOf(results)).toEqual([]);
      expect(await stockOf(product.id)).toBe(100 - BUYERS * 2);
    });
  });
});
