import { Injectable } from '@nestjs/common';
import { NotFoundError } from '../../../shared/errors';
import { ImageStorage } from '../domain/image-storage';
import { ProductRepository } from '../domain/product.repository';
import { deleteImageFiles } from './delete-image-files';

@Injectable()
export class DbDeleteProduct {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly imageStorage: ImageStorage,
  ) {}

  async delete(id: number): Promise<void> {
    const fileKeys = await this.productRepository.delete(id);
    if (!fileKeys) {
      throw new NotFoundError('Product');
    }
    await deleteImageFiles(this.imageStorage, fileKeys);
  }
}
