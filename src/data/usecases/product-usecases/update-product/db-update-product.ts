import {
  Product,
  ProductModel,
} from '../../../../domain/models/product/product';
import { UpdateProduct } from '../../../../domain/usecases/product/update-product/update-product';

import { InvalidPriceError, NotFoundError } from '../../../../shared/errors';
import * as product from '../../../protocols/db/product';
import { Inject, Injectable } from '@nestjs/common';
@Injectable()
export class DbUpdateProduct implements UpdateProduct {
  constructor(
    @Inject(product.UpdateProductRepositoryToken)
    private readonly updateProductRepository: product.UpdateProductRepository,
  ) {}
  async update(id: number, info: Partial<ProductModel>): Promise<Product> {
    if (info.price !== undefined && info.price <= 0) {
      throw new InvalidPriceError();
    }
    const updateOneProduct = await this.updateProductRepository.update(
      id,
      info,
    );
    if (!updateOneProduct) {
      throw new NotFoundError('Product');
    }
    return updateOneProduct;
  }
}
