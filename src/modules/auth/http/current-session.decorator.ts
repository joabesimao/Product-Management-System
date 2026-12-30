import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import type { Session } from '../domain/session';
import type { AuthenticatedRequest } from './authenticated-request';

export const CurrentSession = createParamDecorator(
  (_: unknown, context: ExecutionContext): Session => {
    const { session } = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>();
    if (!session) throw new UnauthorizedException('Token not provided');
    return session;
  },
);
