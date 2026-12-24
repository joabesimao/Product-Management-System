import { Product } from '../product';

export interface UpdateProductRepository {
  update(id: number, info: Partial<Product>): Promise<Product | null>;
}

export const UpdateProductRepositoryToken = 'UpdateProductRepositoryToken';
