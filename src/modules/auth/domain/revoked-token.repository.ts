import type { Session } from './session';

export abstract class RevokedTokenRepository {
  abstract revoke(session: Session): Promise<void>;
  abstract isRevoked(tokenId: string): Promise<boolean>;
}
