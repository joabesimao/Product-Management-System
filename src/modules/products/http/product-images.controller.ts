import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  UploadedFile,
  UseFilters,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Role } from '../../../shared/constants/role';
import { Roles } from '../../../shared/decorators/roles.decorator';
import { ParseIdPipe } from '../../../shared/pipes/parse-id.pipe';
import { ValidationException } from '../../../shared/pipes/validation-exception';
import { ZodValidationPipe } from '../../../shared/pipes/zod-validation.pipe';
import { DbAddProductImage } from '../application/db-add-product-image';
import { DbRemoveProductImage } from '../application/db-remove-product-image';
import { DbReorderProductImages } from '../application/db-reorder-product-images';
import type { ProductImage } from '../domain/product-image';
import { ImageUploadExceptionFilter } from './image-upload-exception.filter';
import { reorderImagesSchema, type ReorderImagesInput } from './product.schema';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

interface UploadedImage {
  buffer: Buffer;
}

@Roles([Role.ADMIN])
@Controller('products/:id/images')
export class ProductImagesController {
  constructor(
    private readonly addProductImage: DbAddProductImage,
    private readonly reorderProductImages: DbReorderProductImages,
    private readonly removeProductImage: DbRemoveProductImage,
  ) {}

  @Post()
  @UseFilters(ImageUploadExceptionFilter)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_IMAGE_BYTES, files: 1, fields: 0 },
    }),
  )
  add(
    @Param('id', ParseIdPipe) id: number,
    @UploadedFile() file: UploadedImage | undefined,
  ): Promise<ProductImage> {
    if (!file) {
      throw new ValidationException(['file: is required']);
    }
    return this.addProductImage.add(id, file.buffer);
  }

  @Put('order')
  reorder(
    @Param('id', ParseIdPipe) id: number,
    @Body(new ZodValidationPipe(reorderImagesSchema)) body: ReorderImagesInput,
  ): Promise<ProductImage[]> {
    return this.reorderProductImages.reorder(id, body.imageIds);
  }

  @Delete(':imageId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('id', ParseIdPipe) id: number,
    @Param('imageId', ParseIdPipe) imageId: number,
  ): Promise<void> {
    return this.removeProductImage.remove(id, imageId);
  }
}
