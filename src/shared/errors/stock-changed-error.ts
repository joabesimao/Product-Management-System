import { DomainError } from './domain-error';

export class StockChangedError extends DomainError {
  constructor() {
    super('The stock changed since it was read');
  }
}
