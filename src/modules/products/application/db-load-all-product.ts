import { Injectable } from '@nestjs/common';
import { Product } from '../domain/product';
import { ProductRepository } from '../domain/product.repository';

@Injectable()
export class DbLoadAllProduct {
  constructor(private readonly productRepository: ProductRepository) {}

  async load(): Promise<Product[]> {
    return this.productRepository.loadAll();
  }
}
