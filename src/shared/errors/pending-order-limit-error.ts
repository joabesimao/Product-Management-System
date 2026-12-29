import { DomainError } from './domain-error';

export class PendingOrderLimitError extends DomainError {
  constructor() {
    super('Too many unpaid orders');
  }
}
