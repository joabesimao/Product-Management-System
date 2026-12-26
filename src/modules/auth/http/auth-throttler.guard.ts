import {
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import {
  minutes,
  ThrottlerGuard,
  type ThrottlerLimitDetail,
  type ThrottlerOptions,
} from '@nestjs/throttler';
import type { Request, Response } from 'express';

const ACCOUNT_THROTTLER = 'account';

export const authThrottlers: ThrottlerOptions[] = [
  { name: 'ip', limit: 30, ttl: minutes(1), setHeaders: false },
  {
    name: ACCOUNT_THROTTLER,
    limit: 10,
    ttl: minutes(15),
    setHeaders: false,
  },
];

const emailOf = (request: Request): string => {
  const body = request.body as { email?: unknown } | undefined;
  return typeof body?.email === 'string' ? body.email.toLowerCase() : '';
};

@Injectable()
export class AuthThrottlerGuard extends ThrottlerGuard {
  protected generateKey(
    context: ExecutionContext,
    ip: string,
    name: string,
  ): string {
    if (name !== ACCOUNT_THROTTLER) return super.generateKey(context, ip, name);

    const email = emailOf(context.switchToHttp().getRequest<Request>());
    return super.generateKey(context, `${ip}-${email}`, name);
  }

  protected throwThrottlingException(
    context: ExecutionContext,
    { timeToBlockExpire }: ThrottlerLimitDetail,
  ): Promise<void> {
    const statusCode = HttpStatus.TOO_MANY_REQUESTS;
    context
      .switchToHttp()
      .getResponse<Response>()
      .header('Retry-After', String(timeToBlockExpire));

    throw new HttpException(
      {
        statusCode,
        error: 'Too Many Requests',
        message: 'Too many attempts, try again later',
      },
      statusCode,
    );
  }
}
