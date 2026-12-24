import {
  ArgumentsHost,
  Catch,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';

const isHttpError = (exception: unknown): boolean =>
  exception instanceof HttpException ||
  (exception instanceof Error &&
    'statusCode' in exception &&
    typeof exception.statusCode === 'number');

@Catch()
export class UnexpectedExceptionFilter extends BaseExceptionFilter {
  private readonly errorLogger = new Logger(UnexpectedExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    if (isHttpError(exception)) {
      super.catch(exception, host);
      return;
    }

    if (exception instanceof Error) {
      this.errorLogger.error(exception.message, exception.stack);
    } else {
      this.errorLogger.error(exception);
    }

    const statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    super.catch(
      new HttpException(
        { statusCode, error: 'ServerError', message: 'Internal server error' },
        statusCode,
      ),
      host,
    );
  }
}
