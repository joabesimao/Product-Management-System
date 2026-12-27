import { CartLine } from './cart';

export abstract class CartRepository {
  abstract load(accountId: number): Promise<CartLine[]>;
  abstract setItem(
    accountId: number,
    productId: number,
    quantity: number,
  ): Promise<boolean>;
  abstract removeItem(accountId: number, productId: number): Promise<boolean>;
}
