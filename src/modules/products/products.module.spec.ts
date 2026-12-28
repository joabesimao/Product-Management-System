import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../infra/db/prisma/prisma-service';
import { ImageProcessor } from './domain/image-processor';
import { ImageStorage } from './domain/image-storage';
import { ProductImageRepository } from './domain/product-image.repository';
import { ProductRepository } from './domain/product.repository';
import { AdminProductsController } from './http/admin-products.controller';
import { ImagesController } from './http/images.controller';
import { ProductImagesController } from './http/product-images.controller';
import { ProductsController } from './http/products.controller';
import { LocalImageStorage } from './infra/local-image-storage';
import { PrismaProductImageRepository } from './infra/prisma-product-image.repository';
import { PrismaProductRepository } from './infra/prisma-product.repository';
import { SharpImageProcessor } from './infra/sharp-image-processor';
import { ProductsModule } from './products.module';

jest.mock('@nestjs/config', () => ({ ConfigService: class ConfigService {} }));

@Global()
@Module({
  providers: [{ provide: ConfigService, useValue: { get: () => './uploads' } }],
  exports: [ConfigService],
})
class FakeConfigModule {}

describe('ProductsModule', () => {
  let moduleRef: TestingModule;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [FakeConfigModule, ProductsModule],
    })
      .overrideProvider(PrismaService)
      .useValue({})
      .compile();
  });

  it('resolves the controllers with their use cases', () => {
    expect(moduleRef.get(AdminProductsController)).toBeInstanceOf(
      AdminProductsController,
    );
    expect(moduleRef.get(ProductsController)).toBeInstanceOf(
      ProductsController,
    );
    expect(moduleRef.get(ProductImagesController)).toBeInstanceOf(
      ProductImagesController,
    );
    expect(moduleRef.get(ImagesController)).toBeInstanceOf(ImagesController);
  });

  it('binds ProductRepository to the Prisma implementation', () => {
    expect(moduleRef.get(ProductRepository)).toBeInstanceOf(
      PrismaProductRepository,
    );
    expect(moduleRef.get(ProductImageRepository)).toBeInstanceOf(
      PrismaProductImageRepository,
    );
  });

  it('binds the image contracts to sharp and the local disk', () => {
    expect(moduleRef.get(ImageProcessor)).toBeInstanceOf(SharpImageProcessor);
    expect(moduleRef.get(ImageStorage)).toBeInstanceOf(LocalImageStorage);
  });
});
