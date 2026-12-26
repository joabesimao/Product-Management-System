import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedError } from '../../../shared/errors';
import { AccountModel } from '../domain/account';
import { AccountRepository } from '../domain/account.repository';
import { PasswordHasher } from '../domain/password-hasher';

export type Credentials = Pick<AccountModel, 'email' | 'password'>;

@Injectable()
export class DbAuthentication {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly jwtService: JwtService,
  ) {}

  async auth({ email, password }: Credentials): Promise<string> {
    const account = await this.accountRepository.loadByEmail(email);

    if (!account) throw new UnauthorizedError();

    const isValid = await this.passwordHasher.compare(
      password,
      account.password,
    );

    if (!isValid) throw new UnauthorizedError();

    return this.jwtService.sign({ sub: account.id, role: account.role });
  }
}
