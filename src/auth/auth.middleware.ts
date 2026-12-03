import {
  Injectable,
  NestMiddleware,
  UnauthorizedException,
} from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';
import type { NextFunction, Request, Response } from 'express';

@Injectable()
export class AuthMiddleware implements NestMiddleware {
  constructor(private readonly jwtService: JwtService) {}

  use(req: Request, _res: Response, next: NextFunction) {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      throw new UnauthorizedException('Token não fornecido');
    }

    try {
      const token = this.jwtService.verify<Record<string, unknown>>(authHeader);
      if (!token) {
        // Exemplo simples
        throw new UnauthorizedException('Token inválido');
      }
    } catch {
      throw new UnauthorizedException('Token inválido');
    }

    next();
  }
}
