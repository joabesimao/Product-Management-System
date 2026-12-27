import { DomainError } from './domain-error';

export class InvalidOrderStatusError extends DomainError {
  constructor(from: string, to: string) {
    super(`Order cannot change from ${from} to ${to}`);
  }
}
