import { DomainError } from './domain-error';

export class EmailInUseError extends DomainError {
  constructor() {
    super('Email is already in use');
  }
}
