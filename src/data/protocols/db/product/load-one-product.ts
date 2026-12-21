import { Product } from '../../../../domain/models/product/product';

export interface LoadOneProductRepository {
  loadOne(id: number): Promise<Product | null>;
}

export const LoadOneProductRepositoryToken = 'LoadOneProductRepositoryToken';
