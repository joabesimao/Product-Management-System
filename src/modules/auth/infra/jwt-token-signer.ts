import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Account } from '../domain/account';
import { TokenSigner } from '../domain/token-signer';

@Injectable()
export class JwtTokenSigner implements TokenSigner {
  constructor(private readonly jwtService: JwtService) {}

  sign({ id, role }: Pick<Account, 'id' | 'role'>): string {
    return this.jwtService.sign({ sub: id, role });
  }
}
