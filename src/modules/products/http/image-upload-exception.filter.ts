import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import { InvalidImageError } from '../../../shared/errors';
import { ValidationException } from '../../../shared/pipes/validation-exception';

@Catch(BadRequestException, InvalidImageError)
export class ImageUploadExceptionFilter implements ExceptionFilter<Error> {
  catch(error: Error, host: ArgumentsHost): void {
    const exception =
      error instanceof ValidationException
        ? error
        : new ValidationException([`file: ${error.message}`]);

    host
      .switchToHttp()
      .getResponse<Response>()
      .status(exception.getStatus())
      .json(exception.getResponse());
  }
}
