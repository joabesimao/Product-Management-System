import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { z } from 'zod';
import { Role } from '../../../shared/constants/role';
import { Public } from '../../../shared/decorators/public.decorator';
import { RevokedTokenRepository } from '../domain/revoked-token.repository';
import type { AuthenticatedRequest } from './authenticated-request';

const tokenPayloadSchema = z.object({
  sub: z.number().int().positive(),
  role: z.enum(Role),
  jti: z.string().min(1),
  exp: z.number().int(),
});

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly revokedTokens: RevokedTokenRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride(Public, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const [scheme, token] = request.headers.authorization?.split(' ') ?? [];
    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      throw new UnauthorizedException('Token not provided');
    }

    const { sub, role, jti, exp } = await this.verify(token);
    if (await this.revokedTokens.isRevoked(jti)) {
      throw new UnauthorizedException('Invalid token');
    }

    request.user = { id: sub, role };
    request.session = { tokenId: jti, expiresAt: new Date(exp * 1000) };
    return true;
  }

  private async verify(token: string) {
    try {
      return tokenPayloadSchema.parse(await this.jwtService.verifyAsync(token));
    } catch {
      throw new UnauthorizedException('Invalid token');
    }
  }
}
