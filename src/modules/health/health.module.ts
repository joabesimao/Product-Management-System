import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infra/nest/modules/prisma-module';
import { DatabaseHealth } from './domain/database-health';
import { HealthController } from './http/health.controller';
import { PrismaDatabaseHealth } from './infra/prisma-database-health';

@Module({
  imports: [PrismaModule],
  controllers: [HealthController],
  providers: [{ provide: DatabaseHealth, useClass: PrismaDatabaseHealth }],
})
export class HealthModule {}
