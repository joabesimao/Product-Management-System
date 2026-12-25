import { Product, ProductModel } from './product';

export abstract class ProductRepository {
  abstract add(product: ProductModel): Promise<Product>;
  abstract loadAll(): Promise<Product[]>;
  abstract loadOne(id: number): Promise<Product | null>;
  abstract update(
    id: number,
    info: Partial<ProductModel>,
  ): Promise<Product | null>;
  abstract delete(id: number): Promise<boolean>;
}
