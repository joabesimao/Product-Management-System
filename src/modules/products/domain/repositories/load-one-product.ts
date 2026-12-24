import { Product } from '../product';

export interface LoadOneProductRepository {
  loadOne(id: number): Promise<Product | null>;
}

export const LoadOneProductRepositoryToken = 'LoadOneProductRepositoryToken';
