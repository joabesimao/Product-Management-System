import { Injectable } from '@nestjs/common';
import { NotFoundError } from '../../../shared/errors';
import { CustomerOrder, NextOrderStatus } from '../domain/order';
import { OrderRepository } from '../domain/order.repository';

@Injectable()
export class DbChangeOrderStatus {
  constructor(private readonly orderRepository: OrderRepository) {}

  async change(id: number, status: NextOrderStatus): Promise<CustomerOrder> {
    const order = await this.orderRepository.changeStatus(id, status);
    if (!order) {
      throw new NotFoundError('Order');
    }
    return order;
  }
}
