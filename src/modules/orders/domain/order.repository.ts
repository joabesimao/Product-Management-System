import { CustomerOrder, Order, OrderList, OrderQuery } from './order';

export abstract class OrderRepository {
  abstract createFromCart(accountId: number): Promise<Order>;
  abstract loadByAccount(
    accountId: number,
    query: OrderQuery,
  ): Promise<OrderList>;
  abstract loadOneByAccount(
    accountId: number,
    id: number,
  ): Promise<Order | null>;
  abstract loadAll(query: OrderQuery): Promise<OrderList<CustomerOrder>>;
  abstract loadOne(id: number): Promise<CustomerOrder | null>;
}
