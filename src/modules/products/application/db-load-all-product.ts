import { Injectable } from '@nestjs/common/decorators/core/injectable.decorator';
import { Product } from '../domain/product';
import { LoadAllProduct } from '../domain/usecases/load-all-product';
import * as product from '../domain/repositories';
import { Inject } from '@nestjs/common';
@Injectable()
export class DbLoadAllProduct implements LoadAllProduct {
  constructor(
    @Inject(product.LoadAllProductRepositoryToken)
    private readonly loadAllProductRepository: product.LoadAllProductRepository,
  ) {}
  async load(): Promise<Product[]> {
    const loadAllProduct = await this.loadAllProductRepository.loadAll();
    return loadAllProduct;
  }
}
