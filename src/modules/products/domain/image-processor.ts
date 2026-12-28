import type { ImageWidth } from './product-image';

export interface ImageVariant {
  width: ImageWidth;
  content: Buffer;
}

export abstract class ImageProcessor {
  abstract process(content: Buffer): Promise<ImageVariant[]>;
}
