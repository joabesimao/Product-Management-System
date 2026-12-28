import type { StoredImage } from './product-image';

export abstract class ProductImageRepository {
  abstract add(productId: number, fileKey: string): Promise<StoredImage>;
  abstract reorder(
    productId: number,
    imageIds: number[],
  ): Promise<StoredImage[]>;
  abstract remove(
    productId: number,
    imageId: number,
  ): Promise<StoredImage | null>;
}
