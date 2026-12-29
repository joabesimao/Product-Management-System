import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../infra/db/prisma/prisma-service';
import { TRANSACTION_OPTIONS } from '../../../infra/db/prisma/transaction-options';
import { InvalidOrderStatusError } from '../../../shared/errors';
import { PricedLine } from '../../cart/domain/cart';
import {
  assertCanOrder,
  checkOut,
  CUSTOMER_CANCEL_ORIGINS,
  CustomerOrder,
  NextOrderStatus,
  Order,
  OrderList,
  OrderQuery,
  OrderStatus,
  STATUS_ORIGINS,
} from '../domain/order';
import { OrderRepository } from '../domain/order.repository';
import { PaymentStatus } from '../domain/payment';
import { toPayment } from './to-payment';

const WITH_ITEMS = {
  items: { orderBy: { id: 'asc' } },
  payments: { orderBy: { id: 'desc' }, take: 1 },
} satisfies Prisma.OrderInclude;
const WITH_CUSTOMER = {
  ...WITH_ITEMS,
  account: { select: { id: true, name: true, email: true } },
} satisfies Prisma.OrderInclude;

type OrderRecord = Prisma.OrderGetPayload<{ include: typeof WITH_ITEMS }>;
type CustomerOrderRecord = Prisma.OrderGetPayload<{
  include: typeof WITH_CUSTOMER;
}>;
type ProductRow = Omit<PricedLine, 'price' | 'quantity'> & {
  price: Prisma.Decimal;
};
type QuantityRow = Pick<PricedLine, 'productId' | 'quantity'>;

const toOrder = ({
  id,
  status,
  items,
  total,
  payments,
  createdAt,
}: OrderRecord): Order => ({
  id,
  status,
  items: items.map(({ productId, name, price, quantity }) => ({
    productId,
    name,
    price: price.toNumber(),
    quantity,
    subtotal: price.mul(quantity).toNumber(),
  })),
  total: total.toNumber(),
  payment: payments[0] ? toPayment(payments[0]) : null,
  createdAt,
});

const toCustomerOrder = (record: CustomerOrderRecord): CustomerOrder => ({
  ...toOrder(record),
  customer: record.account,
});

const pageArgs = ({ page, limit }: OrderQuery) => ({
  orderBy: { id: 'desc' } as const,
  skip: (page - 1) * limit,
  take: limit,
});

const lockAccount = (tx: Prisma.TransactionClient, accountId: number) =>
  tx.$queryRaw`SELECT "id" FROM "Account" WHERE "id" = ${accountId} FOR NO KEY UPDATE`;

const lockCartProducts = (tx: Prisma.TransactionClient, accountId: number) =>
  tx.$queryRaw<ProductRow[]>`
    SELECT p."id" AS "productId", p."name", p."price", p."stock",
           p."status" AS "active"
    FROM "CartItem" c
    JOIN "Product" p ON p."id" = c."productId"
    WHERE c."accountId" = ${accountId}
    ORDER BY p."id"
    FOR NO KEY UPDATE OF p`;

const lockCartQuantities = (
  tx: Prisma.TransactionClient,
  accountId: number,
  productIds: number[],
) =>
  tx.$queryRaw<QuantityRow[]>`
    SELECT "productId", "quantity"
    FROM "CartItem"
    WHERE "accountId" = ${accountId} AND "productId" = ANY(${productIds})
    FOR UPDATE`;

const loadLockedCart = async (
  tx: Prisma.TransactionClient,
  accountId: number,
): Promise<PricedLine[]> => {
  const products = await lockCartProducts(tx, accountId);
  if (products.length === 0) return [];

  const rows = await lockCartQuantities(
    tx,
    accountId,
    products.map(({ productId }) => productId),
  );
  const quantities = new Map(
    rows.map(({ productId, quantity }) => [productId, quantity]),
  );
  return products.flatMap((product) => {
    const quantity = quantities.get(product.productId);
    return quantity === undefined
      ? []
      : [{ ...product, price: product.price.toNumber(), quantity }];
  });
};

const returnStock = async (tx: Prisma.TransactionClient, orderId: number) => {
  const items = await tx.orderItem.findMany({
    where: { orderId, productId: { not: null } },
    orderBy: { productId: 'asc' },
    select: { productId: true, quantity: true },
  });
  for (const { productId, quantity } of items) {
    if (productId === null) continue;
    await tx.product.updateMany({
      where: { id: productId },
      data: { stock: { increment: quantity } },
    });
  }
};

// A finished order accepts no more payments, and a cancelled one gives back
// what was paid.
const closePayments = async (
  tx: Prisma.TransactionClient,
  orderId: number,
  status: NextOrderStatus,
) => {
  if (status !== OrderStatus.PAID && status !== OrderStatus.CANCELLED) return;
  await tx.payment.updateMany({
    where: { orderId, status: PaymentStatus.PENDING },
    data: { status: PaymentStatus.CANCELLED },
  });
  if (status === OrderStatus.CANCELLED) {
    await tx.payment.updateMany({
      where: { orderId, status: PaymentStatus.APPROVED },
      data: { status: PaymentStatus.REFUNDED },
    });
  }
};

@Injectable()
export class PrismaOrderRepository implements OrderRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createFromCart(accountId: number): Promise<Order> {
    const record = await this.prisma.$transaction(async (tx) => {
      await lockAccount(tx, accountId);
      assertCanOrder(
        await tx.order.count({
          where: { accountId, status: OrderStatus.PENDING },
        }),
      );
      const { items, total } = checkOut(await loadLockedCart(tx, accountId));

      for (const { productId, quantity } of items) {
        await tx.product.update({
          where: { id: productId },
          data: { stock: { decrement: quantity } },
          select: { id: true },
        });
      }
      await tx.cartItem.deleteMany({
        where: {
          accountId,
          productId: { in: items.map(({ productId }) => productId) },
        },
      });

      return tx.order.create({
        data: {
          accountId,
          total,
          items: {
            createMany: {
              data: items.map(({ productId, name, price, quantity }) => ({
                productId,
                name,
                price,
                quantity,
              })),
            },
          },
        },
        include: WITH_ITEMS,
      });
    }, TRANSACTION_OPTIONS);
    return toOrder(record);
  }

  async loadByAccount(
    accountId: number,
    query: OrderQuery,
  ): Promise<OrderList> {
    const where = { accountId, status: query.status };
    const [records, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        include: WITH_ITEMS,
        ...pageArgs(query),
      }),
      this.prisma.order.count({ where }),
    ]);
    return { items: records.map(toOrder), total };
  }

  async loadOneByAccount(accountId: number, id: number): Promise<Order | null> {
    const record = await this.prisma.order.findUnique({
      where: { id, accountId },
      include: WITH_ITEMS,
    });
    return record && toOrder(record);
  }

  async loadAll(query: OrderQuery): Promise<OrderList<CustomerOrder>> {
    const where = { status: query.status };
    const [records, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        include: WITH_CUSTOMER,
        ...pageArgs(query),
      }),
      this.prisma.order.count({ where }),
    ]);
    return { items: records.map(toCustomerOrder), total };
  }

  async loadOne(id: number): Promise<CustomerOrder | null> {
    const record = await this.prisma.order.findUnique({
      where: { id },
      include: WITH_CUSTOMER,
    });
    return record && toCustomerOrder(record);
  }

  async cancelByAccount(accountId: number, id: number): Promise<Order | null> {
    const found = await this.transition(
      { id, accountId },
      CUSTOMER_CANCEL_ORIGINS,
      OrderStatus.CANCELLED,
    );
    return found ? this.loadOneByAccount(accountId, id) : null;
  }

  async changeStatus(
    id: number,
    status: NextOrderStatus,
  ): Promise<CustomerOrder | null> {
    const found = await this.transition({ id }, STATUS_ORIGINS[status], status);
    return found ? this.loadOne(id) : null;
  }

  async loadPendingIds(
    createdBefore: Date,
    afterId: number,
    limit: number,
  ): Promise<number[]> {
    const records = await this.prisma.order.findMany({
      where: {
        status: OrderStatus.PENDING,
        createdAt: { lt: createdBefore },
        id: { gt: afterId },
      },
      orderBy: { id: 'asc' },
      take: limit,
      select: { id: true },
    });
    return records.map(({ id }) => id);
  }

  async expire(id: number): Promise<boolean> {
    try {
      return await this.transition(
        { id },
        [OrderStatus.PENDING],
        OrderStatus.CANCELLED,
      );
    } catch (error) {
      // Paid or cancelled after the ids were loaded.
      if (error instanceof InvalidOrderStatusError) return false;
      throw error;
    }
  }

  private transition(
    where: { id: number; accountId?: number },
    origins: OrderStatus[],
    status: NextOrderStatus,
  ): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.order.updateMany({
        where: { ...where, status: { in: origins } },
        data: { status },
      });
      if (count === 0) {
        const order = await tx.order.findUnique({
          where,
          select: { status: true },
        });
        if (!order) return false;
        throw new InvalidOrderStatusError(order.status, status);
      }
      await closePayments(tx, where.id, status);
      if (status === OrderStatus.CANCELLED) {
        await returnStock(tx, where.id);
      }
      return true;
    }, TRANSACTION_OPTIONS);
  }
}
