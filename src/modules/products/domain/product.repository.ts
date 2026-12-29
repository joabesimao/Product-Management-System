import {
  CategoryQuery,
  CategorySummary,
  Product,
  ProductList,
  ProductModel,
  ProductQuery,
} from './product';

export abstract class ProductRepository {
  abstract add(product: ProductModel): Promise<Product>;
  abstract loadAll(query: ProductQuery): Promise<ProductList>;
  abstract loadCategories(query: CategoryQuery): Promise<CategorySummary[]>;
  abstract loadOne(id: number): Promise<Product | null>;
  abstract update(
    id: number,
    info: Partial<ProductModel>,
    expectedStock?: number,
  ): Promise<Product | null>;
  abstract delete(id: number): Promise<string[] | null>;
}
