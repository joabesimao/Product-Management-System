import { Injectable } from '@nestjs/common';
import { ProductPage, ProductQuery } from '../domain/product';
import { ProductRepository } from '../domain/product.repository';

@Injectable()
export class DbLoadAllProduct {
  constructor(private readonly productRepository: ProductRepository) {}

  async load(query: ProductQuery): Promise<ProductPage> {
    const { items, total } = await this.productRepository.loadAll(query);
    return { items, total, page: query.page, limit: query.limit };
  }
}
