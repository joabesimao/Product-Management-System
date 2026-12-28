import {
  Injectable,
  OnApplicationShutdown,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnApplicationShutdown
{
  constructor() {
    super({ omit: { product: { searchText: true } } });
  }

  async onModuleInit() {
    await this.$connect();
  }

  // Nest runs onModuleDestroy before closing the HTTP server, while requests
  // may still need the database.
  async onApplicationShutdown() {
    await this.$disconnect();
  }
}
