import { Order } from './order';

export abstract class OrderRepository {
  abstract createFromCart(accountId: number): Promise<Order>;
}
