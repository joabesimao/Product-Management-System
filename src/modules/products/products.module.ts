import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infra/nest/modules/prisma-module';
import { DbAddProduct } from './application/db-add-product';
import { DbDeleteProduct } from './application/db-delete-product';
import { DbLoadAllProduct } from './application/db-load-all-product';
import { DbLoadCategories } from './application/db-load-categories';
import { DbLoadOneProduct } from './application/db-load-one-product';
import { DbUpdateProduct } from './application/db-update-product';
import { ProductRepository } from './domain/product.repository';
import { AdminProductsController } from './http/admin-products.controller';
import { ProductsController } from './http/products.controller';
import { PrismaProductRepository } from './infra/prisma-product.repository';

@Module({
  imports: [PrismaModule],
  controllers: [ProductsController, AdminProductsController],
  providers: [
    DbAddProduct,
    DbLoadAllProduct,
    DbLoadCategories,
    DbLoadOneProduct,
    DbUpdateProduct,
    DbDeleteProduct,
    { provide: ProductRepository, useClass: PrismaProductRepository },
  ],
  exports: [DbLoadOneProduct],
})
export class ProductsModule {}
