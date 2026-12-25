import { Injectable } from '@nestjs/common';
import { InvalidPriceError } from '../../../shared/errors';
import { Product, ProductModel } from '../domain/product';
import { ProductRepository } from '../domain/product.repository';

@Injectable()
export class DbAddProduct {
  constructor(private readonly productRepository: ProductRepository) {}

  async add(product: ProductModel): Promise<Product> {
    if (product.price <= 0) {
      throw new InvalidPriceError();
    }
    return this.productRepository.add(product);
  }
}
