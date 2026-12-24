import { Product } from '../product';

export interface LoadAllProduct {
  load(): Promise<Product[]>;
}

export const LoadAllProductToken = 'LoadAllProduct';
