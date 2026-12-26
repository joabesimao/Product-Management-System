import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PasswordHasher } from '../domain/password-hasher';

const SALT_ROUNDS = 12;
const UNKNOWN_ACCOUNT_HASH =
  '$2b$12$qMtQfJK6uWndZ0buw33Kae/PWgK3AN.D4jhtN.EGd5XgjcQc/do/i';

@Injectable()
export class BcryptPasswordHasher implements PasswordHasher {
  hash(password: string): Promise<string> {
    return bcrypt.hash(password, SALT_ROUNDS);
  }

  async compare(password: string, hash: string | null): Promise<boolean> {
    const matches = await bcrypt.compare(
      password,
      hash ?? UNKNOWN_ACCOUNT_HASH,
    );
    return hash !== null && matches;
  }
}
