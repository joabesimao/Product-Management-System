import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../infra/db/prisma/prisma-service';
import { ProductRepository } from './domain/product.repository';
import { AdminProductsController } from './http/admin-products.controller';
import { ProductsController } from './http/products.controller';
import { PrismaProductRepository } from './infra/prisma-product.repository';
import { ProductsModule } from './products.module';

describe('ProductsModule', () => {
  let moduleRef: TestingModule;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({ imports: [ProductsModule] })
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
  });

  it('binds ProductRepository to the Prisma implementation', () => {
    expect(moduleRef.get(ProductRepository)).toBeInstanceOf(
      PrismaProductRepository,
    );
  });
});
