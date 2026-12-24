import { Inject, Injectable } from '@nestjs/common';
import { Product } from '../domain/product';
import { LoadProductById } from '../domain/usecases/load-one-product';
import { NotFoundError } from '../../../shared/errors';
import * as product from '../domain/repositories';
@Injectable()
export class DbLoadOneProduct implements LoadProductById {
  constructor(
    @Inject(product.LoadOneProductRepositoryToken)
    private readonly loadOneProductRepository: product.LoadOneProductRepository,
  ) {}
  async loadOne(id: number): Promise<Product> {
    const loadOneProduct = await this.loadOneProductRepository.loadOne(id);
    if (!loadOneProduct) {
      throw new NotFoundError('Product');
    }
    return loadOneProduct;
  }
}
