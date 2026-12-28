import { DomainError } from './domain-error';

export class InvalidImageError extends DomainError {
  constructor() {
    super('File must be a valid JPEG, PNG or WebP image');
  }
}
