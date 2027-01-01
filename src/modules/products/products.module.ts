import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../infra/config/env';
import { PrismaService } from '../../infra/db/prisma/prisma-service';
import { PrismaModule } from '../../infra/nest/modules/prisma-module';
import { DbAddProduct } from './application/db-add-product';
import { DbAddProductImage } from './application/db-add-product-image';
import { DbDeleteProduct } from './application/db-delete-product';
import { DbLoadAllProduct } from './application/db-load-all-product';
import { DbLoadCategories } from './application/db-load-categories';
import { DbLoadImageFile } from './application/db-load-image-file';
import { DbLoadOneProduct } from './application/db-load-one-product';
import { DbRemoveProductImage } from './application/db-remove-product-image';
import { DbReorderProductImages } from './application/db-reorder-product-images';
import { DbUpdateProduct } from './application/db-update-product';
import { ImageProcessor } from './domain/image-processor';
import { ImageStorage } from './domain/image-storage';
import { ProductImageRepository } from './domain/product-image.repository';
import { ProductRepository } from './domain/product.repository';
import { AdminProductsController } from './http/admin-products.controller';
import { ImagesController } from './http/images.controller';
import { ProductImagesController } from './http/product-images.controller';
import { ProductsController } from './http/products.controller';
import { DatabaseImageStorage } from './infra/database-image-storage';
import { LocalImageStorage } from './infra/local-image-storage';
import { PrismaProductImageRepository } from './infra/prisma-product-image.repository';
import { PrismaProductRepository } from './infra/prisma-product.repository';
import { SharpImageProcessor } from './infra/sharp-image-processor';

@Module({
  imports: [PrismaModule],
  controllers: [
    ProductsController,
    AdminProductsController,
    ProductImagesController,
    ImagesController,
  ],
  providers: [
    DbAddProduct,
    DbLoadAllProduct,
    DbLoadCategories,
    DbLoadOneProduct,
    DbUpdateProduct,
    DbDeleteProduct,
    DbAddProductImage,
    DbReorderProductImages,
    DbRemoveProductImage,
    DbLoadImageFile,
    { provide: ProductRepository, useClass: PrismaProductRepository },
    { provide: ProductImageRepository, useClass: PrismaProductImageRepository },
    { provide: ImageProcessor, useClass: SharpImageProcessor },
    {
      provide: ImageStorage,
      inject: [ConfigService, PrismaService],
      useFactory: (config: ConfigService<Env, true>, prisma: PrismaService) =>
        config.get('IMAGE_STORAGE', { infer: true }) === 'database'
          ? new DatabaseImageStorage(prisma)
          : new LocalImageStorage(config),
    },
  ],
  exports: [DbLoadOneProduct],
})
export class ProductsModule {}
