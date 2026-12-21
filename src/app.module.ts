import { MiddlewareConsumer, Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';

import { AuthMiddleware } from './auth/auth.middleware';
import { validateEnv } from './infra/config/env';
import { AuthModule } from './infra/nest/modules/auth-module';
import { PrismaModule } from './infra/nest/modules/prisma-module';
import { ProductsModule } from './infra/nest/modules/product-module';
import { DomainExceptionFilter } from './shared/filters/domain-exception.filter';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validate: validateEnv,
    }),
    PrismaModule,
    ProductsModule,
    AuthModule,
  ],
  providers: [{ provide: APP_FILTER, useClass: DomainExceptionFilter }],
})
export class AppModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(AuthMiddleware).forRoutes('/products');
  }
}
