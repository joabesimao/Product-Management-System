import { Reflector } from '@nestjs/core';
import type { Role } from '../constants/role';

export const Roles = Reflector.createDecorator<Role[]>();
