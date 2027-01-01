import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { validateEnv } from './infra/config/env';
import { PrismaModule } from './infra/nest/modules/prisma-module';
import { AuthModule } from './modules/auth/auth.module';
import { CartModule } from './modules/cart/cart.module';
import { DocsModule } from './modules/docs/docs.module';
import { HealthModule } from './modules/health/health.module';
import { OrdersModule } from './modules/orders/orders.module';
import { ProductsModule } from './modules/products/products.module';
import { exceptionFilterProviders } from './shared/filters';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validate: validateEnv,
    }),
    PrismaModule,
    ProductsModule,
    CartModule,
    OrdersModule,
    AuthModule,
    HealthModule,
    DocsModule,
  ],
  providers: exceptionFilterProviders,
})
export class AppModule {}
