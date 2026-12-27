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

export interface Pagination {
  page: number;
  limit: number;
}

export interface ProductList {
  items: Product[];
  total: number;
}

export type ProductPage = ProductList & Pagination;
