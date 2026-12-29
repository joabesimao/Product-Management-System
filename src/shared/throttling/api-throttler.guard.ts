import { ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  minutes,
  SkipThrottle,
  ThrottlerGuard,
  type ThrottlerLimitDetail,
  type ThrottlerStorage,
} from '@nestjs/throttler';
import { throwTooManyRequests } from './too-many-requests';

const API_THROTTLER = 'api';

export const SkipApiThrottle = () => SkipThrottle({ [API_THROTTLER]: true });

// One counter per ip for the whole api. The login and signup limits are separate.
@Injectable()
export class ApiThrottlerGuard extends ThrottlerGuard {
  constructor(
    requestsPerMinute: number,
    storage: ThrottlerStorage,
    reflector: Reflector,
  ) {
    super(
      [
        {
          name: API_THROTTLER,
          limit: requestsPerMinute,
          ttl: minutes(1),
          setHeaders: false,
        },
      ],
      storage,
      reflector,
    );
  }

  protected generateKey(
    _context: ExecutionContext,
    ip: string,
    name: string,
  ): string {
    return `${name}-${ip}`;
  }

  protected throwThrottlingException(
    context: ExecutionContext,
    detail: ThrottlerLimitDetail,
  ): Promise<void> {
    return throwTooManyRequests(
      context,
      detail,
      'Too many requests, try again later',
    );
  }
}
