import { Injectable, Logger } from '@nestjs/common';
import sharp from 'sharp';
import { InvalidImageError } from '../../../shared/errors';
import { ImageProcessor, ImageVariant } from '../domain/image-processor';
import { IMAGE_WIDTHS } from '../domain/product-image';

const MAX_INPUT_PIXELS = 50_000_000;
const MAX_WEBP_DIMENSION = 16_383;

const startsWith = (content: Buffer, signature: string, offset = 0): boolean =>
  content
    .subarray(offset, offset + signature.length)
    .equals(Buffer.from(signature, 'latin1'));

const isAcceptedFormat = (content: Buffer): boolean =>
  startsWith(content, '\xff\xd8\xff') ||
  startsWith(content, '\x89PNG\r\n\x1a\n') ||
  (startsWith(content, 'RIFF') && startsWith(content, 'WEBP', 8));

@Injectable()
export class SharpImageProcessor implements ImageProcessor {
  private readonly logger = new Logger(SharpImageProcessor.name);
  private queue: Promise<unknown> = Promise.resolve();

  async process(content: Buffer): Promise<ImageVariant[]> {
    if (!isAcceptedFormat(content)) {
      throw new InvalidImageError();
    }

    const variants = this.queue.then(() => this.resize(content));
    this.queue = variants.catch(() => undefined);
    return variants;
  }

  private async resize(content: Buffer): Promise<ImageVariant[]> {
    try {
      const image = sharp(content, {
        autoOrient: true,
        limitInputPixels: MAX_INPUT_PIXELS,
      });
      return await Promise.all(
        IMAGE_WIDTHS.map(async (width) => ({
          width,
          content: await image
            .clone()
            .resize({
              width,
              height: MAX_WEBP_DIMENSION,
              fit: 'inside',
              withoutEnlargement: true,
            })
            .webp()
            .toBuffer(),
        })),
      );
    } catch (error) {
      this.logger.warn(
        `Could not process an image: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw new InvalidImageError();
    }
  }
}
