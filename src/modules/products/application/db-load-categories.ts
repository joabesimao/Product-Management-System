import { Injectable } from '@nestjs/common';
import { CategoryQuery, CategorySummary } from '../domain/product';
import { ProductRepository } from '../domain/product.repository';

@Injectable()
export class DbLoadCategories {
  constructor(private readonly productRepository: ProductRepository) {}

  async load(query: CategoryQuery): Promise<CategorySummary[]> {
    const categories = await this.productRepository.loadCategories(query);
    return categories.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }
}
