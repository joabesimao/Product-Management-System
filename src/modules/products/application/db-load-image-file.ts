import { Injectable } from '@nestjs/common';
import { NotFoundError } from '../../../shared/errors';
import { ImageStorage } from '../domain/image-storage';

@Injectable()
export class DbLoadImageFile {
  constructor(private readonly imageStorage: ImageStorage) {}

  async load(name: string): Promise<Buffer> {
    const content = await this.imageStorage.read(name);
    if (!content) {
      throw new NotFoundError('Image');
    }
    return content;
  }
}
