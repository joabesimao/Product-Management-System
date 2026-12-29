import { Controller, Get, Param, Res, StreamableFile } from '@nestjs/common';
import type { Response } from 'express';
import { Public } from '../../../shared/decorators/public.decorator';
import { SkipApiThrottle } from '../../../shared/throttling/api-throttler.guard';
import { NotFoundError } from '../../../shared/errors';
import { DbLoadImageFile } from '../application/db-load-image-file';
import { IMAGE_WIDTHS } from '../domain/product-image';

const IMAGE_NAME = new RegExp(
  `^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}-(${IMAGE_WIDTHS.join('|')})\\.webp$`,
);

@SkipApiThrottle()
@Controller('images')
export class ImagesController {
  constructor(private readonly loadImageFile: DbLoadImageFile) {}

  @Public()
  @Get(':file')
  async find(
    @Param('file') file: string,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile> {
    if (!IMAGE_NAME.test(file)) {
      throw new NotFoundError('Image');
    }
    const content = await this.loadImageFile.load(file);
    response.set({
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    });
    return new StreamableFile(content, {
      type: 'image/webp',
      length: content.length,
    });
  }
}
