import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infra/db/prisma/prisma-service';
import { DatabaseHealth } from '../domain/database-health';

@Injectable()
export class PrismaDatabaseHealth implements DatabaseHealth {
  constructor(private readonly prisma: PrismaService) {}

  async check(): Promise<void> {
    await this.prisma.$queryRaw`SELECT 1`;
  }
}
