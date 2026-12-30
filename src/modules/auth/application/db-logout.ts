import { Injectable } from '@nestjs/common';
import { RevokedTokenRepository } from '../domain/revoked-token.repository';
import type { Session } from '../domain/session';

@Injectable()
export class DbLogout {
  constructor(private readonly revokedTokens: RevokedTokenRepository) {}

  async logout(session: Session): Promise<void> {
    await this.revokedTokens.revoke(session);
  }
}
