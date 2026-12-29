import { ExecutionContext, HttpException, HttpStatus } from '@nestjs/common';
import type { ThrottlerLimitDetail } from '@nestjs/throttler';
import type { Response } from 'express';

export const throwTooManyRequests = (
  context: ExecutionContext,
  { timeToBlockExpire }: ThrottlerLimitDetail,
  message: string,
): never => {
  const statusCode = HttpStatus.TOO_MANY_REQUESTS;
  context
    .switchToHttp()
    .getResponse<Response>()
    .header('Retry-After', String(timeToBlockExpire));

  throw new HttpException(
    { statusCode, error: 'Too Many Requests', message },
    statusCode,
  );
};
