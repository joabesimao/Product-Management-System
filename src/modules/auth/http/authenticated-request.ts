import type { Request } from 'express';
import type { Role } from '../../../shared/constants/role';
import type { Session } from '../domain/session';

export interface AuthenticatedUser {
  id: number;
  role: Role;
}

export type AuthenticatedRequest = Request & {
  user?: AuthenticatedUser;
  session?: Session;
};
