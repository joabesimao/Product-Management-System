import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { ImageProcessor } from '../domain/image-processor';
import { ImageStorage } from '../domain/image-storage';
import {
  imageFileName,
  ProductImage,
  toProductImage,
} from '../domain/product-image';
import { ProductImageRepository } from '../domain/product-image.repository';
import { deleteImageFiles } from './delete-image-files';

@Injectable()
export class DbAddProductImage {
  constructor(
    private readonly imageProcessor: ImageProcessor,
    private readonly imageStorage: ImageStorage,
    private readonly productImageRepository: ProductImageRepository,
  ) {}

  async add(productId: number, content: Buffer): Promise<ProductImage> {
    const variants = await this.imageProcessor.process(content);
    const fileKey = randomUUID();
    try {
      await this.imageStorage.save(
        variants.map((variant) => ({
          name: imageFileName(fileKey, variant.width),
          content: variant.content,
        })),
      );
      return toProductImage(
        await this.productImageRepository.add(productId, fileKey),
      );
    } catch (error) {
      await deleteImageFiles(this.imageStorage, [fileKey]);
      throw error;
    }
  }
}
