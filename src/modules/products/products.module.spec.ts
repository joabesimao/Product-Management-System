import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../infra/db/prisma/prisma-service';
import { DbAddProduct } from './application/db-add-product';
import { DbDeleteProduct } from './application/db-delete-product';
import { DbLoadAllProduct } from './application/db-load-all-product';
import { DbLoadOneProduct } from './application/db-load-one-product';
import { DbUpdateProduct } from './application/db-update-product';
import { AddProductToken } from './domain/usecases/add-product';
import { DeleteProductToken } from './domain/usecases/delete-product';
import { LoadAllProductToken } from './domain/usecases/load-all-product';
import { LoadOneProductToken } from './domain/usecases/load-one-product';
import { UpdateProductToken } from './domain/usecases/update-product';
import { ProductsModule } from './products.module';

describe('ProductsModule', () => {
  let moduleRef: TestingModule;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({ imports: [ProductsModule] })
      .overrideProvider(PrismaService)
      .useValue({})
      .compile();
  });

  it.each([
    [AddProductToken, DbAddProduct],
    [LoadAllProductToken, DbLoadAllProduct],
    [LoadOneProductToken, DbLoadOneProduct],
    [UpdateProductToken, DbUpdateProduct],
    [DeleteProductToken, DbDeleteProduct],
  ])('binds %s to its use case', (token, UseCase) => {
    expect(moduleRef.get<unknown>(token)).toBeInstanceOf(UseCase);
  });
});
