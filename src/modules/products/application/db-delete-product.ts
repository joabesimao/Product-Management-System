import { Inject, Injectable } from '@nestjs/common';

import { DeleteProductById } from '../domain/usecases/delete-product';
import { NotFoundError } from '../../../shared/errors';
import * as product from '../domain/repositories';
@Injectable()
export class DbDeleteProduct implements DeleteProductById {
  constructor(
    @Inject(product.DeleteProductRepositoryToken)
    private readonly deleteProductRepository: product.DeleteProductRepository,
  ) {}
  async delete(id: number): Promise<void> {
    const deleted = await this.deleteProductRepository.delete(id);
    if (!deleted) {
      throw new NotFoundError('Product');
    }
  }
}
