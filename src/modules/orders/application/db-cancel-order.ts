import { Injectable } from '@nestjs/common';
import { NotFoundError } from '../../../shared/errors';
import { Order } from '../domain/order';
import { OrderRepository } from '../domain/order.repository';

@Injectable()
export class DbCancelOrder {
  constructor(private readonly orderRepository: OrderRepository) {}

  async cancel(accountId: number, id: number): Promise<Order> {
    const order = await this.orderRepository.cancelByAccount(accountId, id);
    if (!order) {
      throw new NotFoundError('Order');
    }
    return order;
  }
}
