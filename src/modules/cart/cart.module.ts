import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infra/nest/modules/prisma-module';
import { ProductsModule } from '../products/products.module';
import { DbLoadCart } from './application/db-load-cart';
import { DbRemoveCartItem } from './application/db-remove-cart-item';
import { DbSetCartItem } from './application/db-set-cart-item';
import { CartRepository } from './domain/cart.repository';
import { CartController } from './http/cart.controller';
import { PrismaCartRepository } from './infra/prisma-cart.repository';

@Module({
  imports: [PrismaModule, ProductsModule],
  controllers: [CartController],
  providers: [
    DbLoadCart,
    DbSetCartItem,
    DbRemoveCartItem,
    { provide: CartRepository, useClass: PrismaCartRepository },
  ],
})
export class CartModule {}
