import { Product, ProductModel } from '../product';

export interface UpdateProduct {
  update(id: number, info: Partial<ProductModel>): Promise<Product>;
}

export const UpdateProductToken = 'UpdateProductToken';
