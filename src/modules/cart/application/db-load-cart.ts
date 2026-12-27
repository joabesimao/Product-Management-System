import { Injectable } from '@nestjs/common';
import { buildCart, Cart } from '../domain/cart';
import { CartRepository } from '../domain/cart.repository';

@Injectable()
export class DbLoadCart {
  constructor(private readonly cartRepository: CartRepository) {}

  async load(accountId: number): Promise<Cart> {
    return buildCart(await this.cartRepository.load(accountId));
  }
}
