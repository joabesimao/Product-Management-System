import { Injectable, Logger } from '@nestjs/common';
import { OrderRepository } from '../domain/order.repository';

const BATCH_SIZE = 100;

@Injectable()
export class DbExpireOrders {
  private readonly logger = new Logger(DbExpireOrders.name);

  constructor(private readonly orderRepository: OrderRepository) {}

  async expire(createdBefore: Date, signal?: AbortSignal): Promise<number> {
    let expired = 0;
    let lastId = 0;

    while (!signal?.aborted) {
      const ids = await this.orderRepository.loadPendingIds(
        createdBefore,
        lastId,
        BATCH_SIZE,
      );
      for (const id of ids) {
        if (signal?.aborted) break;
        if (await this.expireOne(id)) expired++;
        lastId = id;
      }
      if (ids.length < BATCH_SIZE) break;
    }
    return expired;
  }

  // One order that fails must not keep the others from expiring.
  private async expireOne(id: number): Promise<boolean> {
    try {
      return await this.orderRepository.expire(id);
    } catch (error) {
      this.logger.error(
        `Could not expire the order ${id}`,
        error instanceof Error ? error.stack : error,
      );
      return false;
    }
  }
}
