import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import type { Env } from './infra/config/env';
import { securityHeaders } from './infra/http/security-headers';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get<ConfigService<Env, true>>(ConfigService);
  app.enableShutdownHooks();
  app.set('trust proxy', config.get('TRUST_PROXY', { infer: true }));
  app.use(securityHeaders());
  await app.listen(config.get('PORT', { infer: true }));
}
void bootstrap();
