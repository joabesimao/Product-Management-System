import {
  Controller,
  Get,
  Header,
  HttpStatus,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PrismaService } from '../../../infra/db/prisma/prisma-service';
import { Public } from '../../../shared/decorators/public.decorator';
import { SkipApiThrottle } from '../../../shared/throttling/api-throttler.guard';

@SkipApiThrottle()
@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  @Header('Cache-Control', 'no-store')
  async check(): Promise<{ status: 'ok' }> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch (error) {
      this.logger.error(error instanceof Error ? error.message : error);
      throw new ServiceUnavailableException({
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
        error: 'ServiceUnavailable',
        message: 'Database unavailable',
      });
    }
    return { status: 'ok' };
  }
}
