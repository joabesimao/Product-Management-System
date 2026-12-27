import { Injectable } from '@nestjs/common';
import { NotFoundError } from '../../../shared/errors';
import { CartRepository } from '../domain/cart.repository';

@Injectable()
export class DbRemoveCartItem {
  constructor(private readonly cartRepository: CartRepository) {}

  async remove(accountId: number, productId: number): Promise<void> {
    const removed = await this.cartRepository.removeItem(accountId, productId);
    if (!removed) {
      throw new NotFoundError('Cart item');
    }
  }
}
