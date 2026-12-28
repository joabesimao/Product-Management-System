import type { Pagination } from '../../../shared/pagination/pagination';
import type { ProductImage } from './product-image';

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
  images: ProductImage[];
}

export const PRODUCT_SORTS = [
  'newest',
  'price_asc',
  'price_desc',
  'name_asc',
] as const;

export type ProductSort = (typeof PRODUCT_SORTS)[number];

export interface ProductVisibility {
  includeInactive?: boolean;
}

export interface ProductFilters {
  category?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
}

export interface ProductQuery
  extends Pagination, ProductVisibility, ProductFilters {
  sort?: ProductSort;
}

export interface CategoryQuery
  extends ProductVisibility, Omit<ProductFilters, 'category'> {}

export interface CategorySummary {
  name: string;
  total: number;
  minPrice: number;
}

export interface ProductList {
  items: Product[];
  total: number;
}

export type ProductPage = ProductList & Pagination;
