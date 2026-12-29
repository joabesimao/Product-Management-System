import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../../infra/config/env';
import { DbExpireOrders } from '../application/db-expire-orders';

const HOUR = 60 * 60 * 1000;
export const EXPIRATION_INTERVAL = 5 * 60 * 1000;

@Injectable()
export class OrderExpirationJob
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(OrderExpirationJob.name);
  private readonly stopping = new AbortController();
  private timer?: NodeJS.Timeout;
  private running?: Promise<void>;

  constructor(
    private readonly expireOrders: DbExpireOrders,
    private readonly config: ConfigService<Env, true>,
  ) {}

  onApplicationBootstrap(): void {
    this.timer = setInterval(() => {
      this.running ??= this.run().finally(() => {
        this.running = undefined;
      });
    }, EXPIRATION_INTERVAL);
    this.timer.unref();
  }

  async onModuleDestroy(): Promise<void> {
    clearInterval(this.timer);
    this.stopping.abort();
    await this.running;
  }

  private async run(): Promise<void> {
    const hours = this.config.get('ORDER_EXPIRATION_HOURS', { infer: true });
    try {
      const expired = await this.expireOrders.expire(
        new Date(Date.now() - hours * HOUR),
        this.stopping.signal,
      );
      if (expired > 0) this.logger.log(`Unpaid orders expired: ${expired}`);
    } catch (error) {
      this.logger.error(
        'Could not expire the unpaid orders',
        error instanceof Error ? error.stack : error,
      );
    }
  }
}
