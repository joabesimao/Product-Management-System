import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../infra/db/prisma/prisma-service';
import { CartLine } from '../../cart/domain/cart';
import {
  checkOut,
  CustomerOrder,
  Order,
  OrderList,
  OrderQuery,
} from '../domain/order';
import { OrderRepository } from '../domain/order.repository';

const TRANSACTION_OPTIONS = { maxWait: 5_000, timeout: 10_000 };

const WITH_ITEMS = {
  items: { orderBy: { id: 'asc' } },
} satisfies Prisma.OrderInclude;
const WITH_CUSTOMER = {
  ...WITH_ITEMS,
  account: { select: { id: true, name: true, email: true } },
} satisfies Prisma.OrderInclude;

type OrderRecord = Prisma.OrderGetPayload<{ include: typeof WITH_ITEMS }>;
type CustomerOrderRecord = Prisma.OrderGetPayload<{
  include: typeof WITH_CUSTOMER;
}>;
type ProductRow = Omit<CartLine, 'price' | 'quantity'> & {
  price: Prisma.Decimal;
};
type QuantityRow = Pick<CartLine, 'productId' | 'quantity'>;

const toOrder = ({
  id,
  status,
  items,
  total,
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
): Promise<CartLine[]> => {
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

@Injectable()
export class PrismaOrderRepository implements OrderRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createFromCart(accountId: number): Promise<Order> {
    const record = await this.prisma.$transaction(async (tx) => {
      await lockAccount(tx, accountId);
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
}
