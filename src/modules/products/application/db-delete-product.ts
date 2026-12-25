import { Injectable } from '@nestjs/common';
import { NotFoundError } from '../../../shared/errors';
import { ProductRepository } from '../domain/product.repository';

@Injectable()
export class DbDeleteProduct {
  constructor(private readonly productRepository: ProductRepository) {}

  async delete(id: number): Promise<void> {
    const deleted = await this.productRepository.delete(id);
    if (!deleted) {
      throw new NotFoundError('Product');
    }
  }
}
