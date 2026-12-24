import { Module } from '@nestjs/common';

import {
  AddProductRepositoryToken,
  DeleteProductRepositoryToken,
  LoadAllProductRepositoryToken,
  LoadOneProductRepositoryToken,
  UpdateProductRepositoryToken,
} from '../../../data/protocols/db/product';
import { DbAddProduct } from '../../../data/usecases/product-usecases/add-product/db-add-product';
import { DbDeleteProduct } from '../../../data/usecases/product-usecases/delete-product/db-delete-product';
import { DbLoadAllProduct } from '../../../data/usecases/product-usecases/load-all-product/db-load-all-product';
import { DbLoadOneProduct } from '../../../data/usecases/product-usecases/load-one-product/db-load-one-product';
import { DbUpdateProduct } from '../../../data/usecases/product-usecases/update-product/db-update-product';
import { AddProductToken } from '../../../domain/usecases/product/add-product/add-product';
import { DeleteProductToken } from '../../../domain/usecases/product/delete-product/delete-product';
import { LoadAllProductToken } from '../../../domain/usecases/product/load-all-product/load-all-product';
import { LoadOneProductToken } from '../../../domain/usecases/product/load-one-product/load-one-product';
import { UpdateProductToken } from '../../../domain/usecases/product/update-product/update-product';
import { ProductsController } from '../../../modules/products/http/products.controller';
import { ProductPostgresRepository } from '../../db/postgres/repositories/product-postgres-repository';
import { PrismaModule } from './prisma-module';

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
