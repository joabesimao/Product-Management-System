import { Injectable } from '@nestjs/common';
import { NotFoundError } from '../../../shared/errors';
import { Product, ProductVisibility } from '../domain/product';
import { ProductRepository } from '../domain/product.repository';

@Injectable()
export class DbLoadOneProduct {
  constructor(private readonly productRepository: ProductRepository) {}

  async loadOne(
    id: number,
    { includeInactive = false }: ProductVisibility = {},
  ): Promise<Product> {
    const product = await this.productRepository.loadOne(id);
    if (!product || (!product.status && !includeInactive)) {
      throw new NotFoundError('Product');
    }
    return product;
  }
}
