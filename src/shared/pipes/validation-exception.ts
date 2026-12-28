import { BadRequestException, HttpStatus } from '@nestjs/common';

export class ValidationException extends BadRequestException {
  constructor(errors: string[]) {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      error: 'ValidationError',
      message: 'Validation failed',
      errors,
    });
  }
}
