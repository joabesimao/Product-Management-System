import { DomainError } from './domain-error';

export class ImageLimitError extends DomainError {
  constructor() {
    super('Product already has the maximum number of images');
  }
}
