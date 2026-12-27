import { DomainError } from './domain-error';

export class UnavailableItemsError extends DomainError {
  constructor() {
    super('Some cart items are unavailable');
  }
}
