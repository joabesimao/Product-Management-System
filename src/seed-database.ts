import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import type { Env } from './infra/config/env';
import { PrismaService } from './infra/db/prisma/prisma-service';
import { DbAddProduct } from './modules/products/application/db-add-product';
import { DbAddProductImage } from './modules/products/application/db-add-product-image';
import { DbDeleteProduct } from './modules/products/application/db-delete-product';
import { catalog } from './seed/catalog';
import { seedCatalog } from './seed/seed-catalog';

const logger = new Logger('SeedDatabase');

async function seedDatabase() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    abortOnError: false,
    logger: ['warn', 'error'],
  });
  app.useLogger(['log', 'warn', 'error']);

  try {
    const config = app.get<ConfigService<Env, true>>(ConfigService);
    if (config.get('NODE_ENV', { infer: true }) === 'production') {
      throw new Error('The sample products are not meant for production');
    }

    logger.log('Adding the sample products and downloading their photos...');
    const { added, skipped } = await seedCatalog(catalog, {
      existingNames: async () => {
        const products = await app
          .get(PrismaService)
          .product.findMany({ select: { name: true } });
        return new Set(products.map(({ name }) => name));
      },
      addProduct: (product) => app.get(DbAddProduct).add(product),
      addPhoto: (id, content) => app.get(DbAddProductImage).add(id, content),
      deleteProduct: (id) => app.get(DbDeleteProduct).delete(id),
    });
    logger.log(`${added} products added, ${skipped} already there`);
  } finally {
    await app.close();
  }
}

seedDatabase().catch((error: unknown) => {
  logger.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
