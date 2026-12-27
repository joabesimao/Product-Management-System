import { DomainError } from './domain-error';

export class EmptyCartError extends DomainError {
  constructor() {
    super('Cart is empty');
  }
}
