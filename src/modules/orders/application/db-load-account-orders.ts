import { Injectable } from '@nestjs/common';
import { NotFoundError } from '../../../shared/errors';
import { Order, OrderPage, OrderQuery } from '../domain/order';
import { OrderRepository } from '../domain/order.repository';

@Injectable()
export class DbLoadAccountOrders {
  constructor(private readonly orderRepository: OrderRepository) {}

  async load(accountId: number, query: OrderQuery): Promise<OrderPage> {
    const { items, total } = await this.orderRepository.loadByAccount(
      accountId,
      query,
    );
    return { items, total, page: query.page, limit: query.limit };
  }

  async loadOne(accountId: number, id: number): Promise<Order> {
    const order = await this.orderRepository.loadOneByAccount(accountId, id);
    if (!order) {
      throw new NotFoundError('Order');
    }
    return order;
  }
}
