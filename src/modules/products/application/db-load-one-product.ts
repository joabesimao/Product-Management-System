import { Injectable } from '@nestjs/common';
import { NotFoundError } from '../../../shared/errors';
import { Product } from '../domain/product';
import { ProductRepository } from '../domain/product.repository';

@Injectable()
export class DbLoadOneProduct {
  constructor(private readonly productRepository: ProductRepository) {}

  async loadOne(id: number): Promise<Product> {
    const product = await this.productRepository.loadOne(id);
    if (!product) {
      throw new NotFoundError('Product');
    }
    return product;
  }
}
