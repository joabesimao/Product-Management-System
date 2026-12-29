import {
  Controller,
  Get,
  Header,
  HttpStatus,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Public } from '../../../shared/decorators/public.decorator';
import { SkipApiThrottle } from '../../../shared/throttling/api-throttler.guard';
import { DatabaseHealth } from '../domain/database-health';

@SkipApiThrottle()
@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(private readonly database: DatabaseHealth) {}

  @Public()
  @Get()
  @Header('Cache-Control', 'no-store')
  async check(): Promise<{ status: 'ok' }> {
    try {
      await this.database.check();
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
