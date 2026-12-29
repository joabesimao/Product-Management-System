import { ArgumentsHost } from '@nestjs/common';
import {
  DomainError,
  EmailInUseError,
  EmptyCartError,
  StockChangedError,
  PendingOrderLimitError,
  InsufficientStockError,
  InvalidOrderStatusError,
  NotFoundError,
  UnauthorizedError,
  UnavailableItemsError,
} from '../errors';
import { DomainExceptionFilter } from './domain-exception.filter';

class UnmappedError extends DomainError {
  constructor() {
    super('unmapped');
  }
}

const makeHost = () => {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({ getResponse: () => ({ status }) }),
  } as unknown as ArgumentsHost;
  return { host, status, json };
};

describe('DomainExceptionFilter', () => {
  const sut = new DomainExceptionFilter();

  it('responds 404 for NotFoundError', () => {
    const { host, status, json } = makeHost();

    sut.catch(new NotFoundError('Product'), host);

    expect(status).toHaveBeenCalledWith(404);
    expect(json).toHaveBeenCalledWith({
      statusCode: 404,
      error: 'NotFoundError',
      message: 'Product not found',
    });
  });

  it('responds 409 for EmailInUseError', () => {
    const { host, status, json } = makeHost();

    sut.catch(new EmailInUseError(), host);

    expect(status).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith({
      statusCode: 409,
      error: 'EmailInUseError',
      message: 'Email is already in use',
    });
  });

  it('responds 409 for InsufficientStockError', () => {
    const { host, status, json } = makeHost();

    sut.catch(new InsufficientStockError(), host);

    expect(status).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith({
      statusCode: 409,
      error: 'InsufficientStockError',
      message: 'Not enough stock',
    });
  });

  it.each([
    new EmptyCartError(),
    new StockChangedError(),
    new PendingOrderLimitError(),
    new UnavailableItemsError(),
    new InvalidOrderStatusError('PENDING', 'SHIPPED'),
  ])('responds 409 for $name', (error) => {
    const { host, status, json } = makeHost();

    sut.catch(error, host);

    expect(status).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith({
      statusCode: 409,
      error: error.name,
      message: error.message,
    });
  });

  it('responds 401 for UnauthorizedError', () => {
    const { host, status, json } = makeHost();

    sut.catch(new UnauthorizedError(), host);

    expect(status).toHaveBeenCalledWith(401);
    expect(json).toHaveBeenCalledWith({
      statusCode: 401,
      error: 'UnauthorizedError',
      message: 'Unauthorized',
    });
  });

  it('responds 400 for an unmapped domain error', () => {
    const { host, status, json } = makeHost();

    sut.catch(new UnmappedError(), host);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      statusCode: 400,
      error: 'UnmappedError',
      message: 'unmapped',
    });
  });
});
