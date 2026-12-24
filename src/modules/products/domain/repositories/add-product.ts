import { AddProductModel } from '../usecases/add-product';
import { Product } from '../product';

export interface AddProductRepository {
  add(product: AddProductModel): Promise<Product>;
}

export const AddProductRepositoryToken = 'AddProductRepository';
