import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infra/nest/modules/prisma-module';
import { HealthController } from './http/health.controller';

@Module({
  imports: [PrismaModule],
  controllers: [HealthController],
})
export class HealthModule {}
