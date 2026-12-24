import { MiddlewareConsumer, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AuthMiddleware } from './auth/auth.middleware';
import { validateEnv } from './infra/config/env';
import { AuthModule } from './infra/nest/modules/auth-module';
import { PrismaModule } from './infra/nest/modules/prisma-module';
import { ProductsModule } from './infra/nest/modules/product-module';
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
    AuthModule,
  ],
  providers: exceptionFilterProviders,
})
export class AppModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(AuthMiddleware).forRoutes('/products');
  }
}
