import { Injectable } from '@nestjs/common';
import { NotFoundError } from '../../../shared/errors';
import { CustomerOrder, OrderPage, OrderQuery } from '../domain/order';
import { OrderRepository } from '../domain/order.repository';

@Injectable()
export class DbLoadOrders {
  constructor(private readonly orderRepository: OrderRepository) {}

  async load(query: OrderQuery): Promise<OrderPage<CustomerOrder>> {
    const { items, total } = await this.orderRepository.loadAll(query);
    return { items, total, page: query.page, limit: query.limit };
  }

  async loadOne(id: number): Promise<CustomerOrder> {
    const order = await this.orderRepository.loadOne(id);
    if (!order) {
      throw new NotFoundError('Order');
    }
    return order;
  }
}
