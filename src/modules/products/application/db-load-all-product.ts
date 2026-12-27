import { Injectable } from '@nestjs/common';
import { Pagination, ProductPage } from '../domain/product';
import { ProductRepository } from '../domain/product.repository';

@Injectable()
export class DbLoadAllProduct {
  constructor(private readonly productRepository: ProductRepository) {}

  async load({ page, limit }: Pagination): Promise<ProductPage> {
    const { items, total } = await this.productRepository.loadAll({
      page,
      limit,
    });
    return { items, total, page, limit };
  }
}
