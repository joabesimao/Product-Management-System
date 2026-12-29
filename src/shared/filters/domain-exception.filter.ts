import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  DomainError,
  EmailInUseError,
  EmptyCartError,
  ImageLimitError,
  InsufficientStockError,
  InvalidImageOrderError,
  InvalidOrderStatusError,
  NotFoundError,
  PendingOrderLimitError,
  StockChangedError,
  UnauthorizedError,
  UnavailableItemsError,
} from '../errors';

type DomainErrorClass = new (...args: never[]) => DomainError;

const statusByError: Array<[DomainErrorClass, HttpStatus]> = [
  [NotFoundError, HttpStatus.NOT_FOUND],
  [EmailInUseError, HttpStatus.CONFLICT],
  [InsufficientStockError, HttpStatus.CONFLICT],
  [StockChangedError, HttpStatus.CONFLICT],
  [EmptyCartError, HttpStatus.CONFLICT],
  [UnavailableItemsError, HttpStatus.CONFLICT],
  [PendingOrderLimitError, HttpStatus.CONFLICT],
  [InvalidOrderStatusError, HttpStatus.CONFLICT],
  [ImageLimitError, HttpStatus.CONFLICT],
  [InvalidImageOrderError, HttpStatus.CONFLICT],
  [UnauthorizedError, HttpStatus.UNAUTHORIZED],
];

@Catch(DomainError)
export class DomainExceptionFilter implements ExceptionFilter<DomainError> {
  catch(error: DomainError, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const statusCode =
      statusByError.find(([ErrorClass]) => error instanceof ErrorClass)?.[1] ??
      HttpStatus.BAD_REQUEST;

    response
      .status(statusCode)
      .json({ statusCode, error: error.name, message: error.message });
  }
}
