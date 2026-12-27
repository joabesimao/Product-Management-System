import { Injectable } from '@nestjs/common';
import { InsufficientStockError, NotFoundError } from '../../../shared/errors';
import { DbLoadOneProduct } from '../../products/application/db-load-one-product';
import { buildCart, Cart } from '../domain/cart';
import { CartRepository } from '../domain/cart.repository';

@Injectable()
export class DbSetCartItem {
  constructor(
    private readonly loadOneProduct: DbLoadOneProduct,
    private readonly cartRepository: CartRepository,
  ) {}

  async set(
    accountId: number,
    productId: number,
    quantity: number,
  ): Promise<Cart> {
    const product = await this.loadOneProduct.loadOne(productId);
    if (product.stock < quantity) {
      throw new InsufficientStockError();
    }
    const saved = await this.cartRepository.setItem(
      accountId,
      productId,
      quantity,
    );
    if (!saved) {
      throw new NotFoundError('Product');
    }
    return buildCart(await this.cartRepository.load(accountId));
  }
}
