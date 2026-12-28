import { Injectable } from '@nestjs/common';
import { ProductImage, toProductImage } from '../domain/product-image';
import { ProductImageRepository } from '../domain/product-image.repository';

@Injectable()
export class DbReorderProductImages {
  constructor(
    private readonly productImageRepository: ProductImageRepository,
  ) {}

  async reorder(
    productId: number,
    imageIds: number[],
  ): Promise<ProductImage[]> {
    const images = await this.productImageRepository.reorder(
      productId,
      imageIds,
    );
    return images.map(toProductImage);
  }
}
