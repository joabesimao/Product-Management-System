import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { parseAdminEnv } from './infra/config/admin-env';
import { DbAddAccount } from './modules/auth/application/db-add-account';
import { Role } from './shared/constants/role';

const logger = new Logger('CreateAdmin');

async function createAdmin() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    abortOnError: false,
    logger: ['warn', 'error'],
  });
  app.useLogger(['log', 'warn', 'error']);

  try {
    const data = parseAdminEnv(process.env);
    const account = await app.get(DbAddAccount).add(data, Role.ADMIN);
    logger.log(`Admin account ${account.id} created`);
  } finally {
    await app.close();
  }
}

createAdmin().catch((error: unknown) => {
  logger.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
