import { Injectable } from '@nestjs/common';
import { InvalidPriceError, NotFoundError } from '../../../shared/errors';
import { Product, ProductModel } from '../domain/product';
import { ProductRepository } from '../domain/product.repository';

@Injectable()
export class DbUpdateProduct {
  constructor(private readonly productRepository: ProductRepository) {}

  async update(
    id: number,
    info: Partial<ProductModel>,
    expectedStock?: number,
  ): Promise<Product> {
    if (info.price !== undefined && info.price <= 0) {
      throw new InvalidPriceError();
    }
    const product = await this.productRepository.update(
      id,
      info,
      expectedStock,
    );
    if (!product) {
      throw new NotFoundError('Product');
    }
    return product;
  }
}
