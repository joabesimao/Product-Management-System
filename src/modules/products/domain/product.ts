import type { Pagination } from '../../../shared/pagination/pagination';

export interface ProductModel {
  name: string;
  description: string;
  price: number;
  stock: number;
  category: string;
  status: boolean;
}

export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  stock: number;
  category: string;
  status: boolean;
}

export const PRODUCT_SORTS = ['newest', 'price_asc', 'price_desc'] as const;

export type ProductSort = (typeof PRODUCT_SORTS)[number];

export interface ProductVisibility {
  includeInactive?: boolean;
}

export interface ProductQuery extends Pagination, ProductVisibility {
  category?: string;
  search?: string;
  sort?: ProductSort;
}

export interface ProductList {
  items: Product[];
  total: number;
}

export type ProductPage = ProductList & Pagination;
