import type { Account } from './account';

export abstract class TokenSigner {
  abstract sign(account: Pick<Account, 'id' | 'role'>): string;
}
