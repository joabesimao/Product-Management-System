import type { Request } from 'express';
import type { Role } from '../../../shared/constants/role';

export interface AuthenticatedUser {
  id: number;
  role: Role;
}

export type AuthenticatedRequest = Request & { user?: AuthenticatedUser };
