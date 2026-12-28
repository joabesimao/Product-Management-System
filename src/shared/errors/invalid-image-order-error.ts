import { DomainError } from './domain-error';

export class InvalidImageOrderError extends DomainError {
  constructor() {
    super('Image order must list every image of the product exactly once');
  }
}
