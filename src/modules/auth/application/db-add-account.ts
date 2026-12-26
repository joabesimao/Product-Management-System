import { Injectable } from '@nestjs/common';
import { Role } from '../../../shared/constants/role';
import { AccountModel, PublicAccount } from '../domain/account';
import { AccountRepository } from '../domain/account.repository';
import { PasswordHasher } from '../domain/password-hasher';

@Injectable()
export class DbAddAccount {
  constructor(
    private readonly passwordHasher: PasswordHasher,
    private readonly accountRepository: AccountRepository,
  ) {}

  async add(
    data: AccountModel,
    role: Role = Role.CUSTOMER,
  ): Promise<PublicAccount> {
    const password = await this.passwordHasher.hash(data.password);
    const account = await this.accountRepository.add({
      ...data,
      password,
      role,
    });
    return { id: account.id, name: account.name, email: account.email };
  }
}
