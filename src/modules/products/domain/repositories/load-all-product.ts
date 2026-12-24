import { Product } from '../product';

export interface LoadAllProductRepository {
  loadAll(): Promise<Product[]>;
}

export const LoadAllProductRepositoryToken = 'LoadAllProductRepositoryToken';
