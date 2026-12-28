import { Injectable } from '@nestjs/common';
import { NotFoundError } from '../../../shared/errors';
import { ImageStorage } from '../domain/image-storage';
import { ProductImageRepository } from '../domain/product-image.repository';
import { deleteImageFiles } from './delete-image-files';

@Injectable()
export class DbRemoveProductImage {
  constructor(
    private readonly productImageRepository: ProductImageRepository,
    private readonly imageStorage: ImageStorage,
  ) {}

  async remove(productId: number, imageId: number): Promise<void> {
    const image = await this.productImageRepository.remove(productId, imageId);
    if (!image) {
      throw new NotFoundError('Image');
    }
    await deleteImageFiles(this.imageStorage, [image.fileKey]);
  }
}
