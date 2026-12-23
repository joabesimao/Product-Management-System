import { DomainError } from './domain-error';

export class InvalidPriceError extends DomainError {
  constructor() {
    super('Price must be greater than zero');
  }
}
