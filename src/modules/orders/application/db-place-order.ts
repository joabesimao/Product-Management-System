import { Injectable } from '@nestjs/common';
import { Order } from '../domain/order';
import { OrderRepository } from '../domain/order.repository';

@Injectable()
export class DbPlaceOrder {
  constructor(private readonly orderRepository: OrderRepository) {}

  async place(accountId: number): Promise<Order> {
    return this.orderRepository.createFromCart(accountId);
  }
}
