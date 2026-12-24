import { Module } from '@nestjs/common';

import {
  AddProductRepositoryToken,
  DeleteProductRepositoryToken,
  LoadAllProductRepositoryToken,
  LoadOneProductRepositoryToken,
  UpdateProductRepositoryToken,
} from './domain/repositories';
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
import { ProductsController } from './http/products.controller';
import { ProductPostgresRepository } from './infra/product-postgres-repository';
import { PrismaModule } from '../../infra/nest/modules/prisma-module';

@Module({
  imports: [PrismaModule],
  controllers: [ProductsController],
  providers: [
    ProductPostgresRepository,
    { provide: AddProductToken, useClass: DbAddProduct },
    { provide: LoadAllProductToken, useClass: DbLoadAllProduct },
    { provide: LoadOneProductToken, useClass: DbLoadOneProduct },
    { provide: UpdateProductToken, useClass: DbUpdateProduct },
    { provide: DeleteProductToken, useClass: DbDeleteProduct },
    {
      provide: AddProductRepositoryToken,
      useExisting: ProductPostgresRepository,
    },
    {
      provide: LoadAllProductRepositoryToken,
      useExisting: ProductPostgresRepository,
    },
    {
      provide: LoadOneProductRepositoryToken,
      useExisting: ProductPostgresRepository,
    },
    {
      provide: UpdateProductRepositoryToken,
      useExisting: ProductPostgresRepository,
    },
    {
      provide: DeleteProductRepositoryToken,
      useExisting: ProductPostgresRepository,
    },
  ],
})
export class ProductsModule {}
