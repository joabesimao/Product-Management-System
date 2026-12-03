import { Injectable } from '@nestjs/common';
import { PublicAccountModel } from '../../../../domain/models/account/account';
import {
  AddAccount,
  AddAccountModel,
} from '../../../../domain/usecases/signup/add-account';

import { BcryptHasher } from '../../../../infra/bcrypt-adapter/bcrypt';
import { AccountPostgresRepository } from '../../../../infra/db/postgres/repositories/account-postgres-repository';

@Injectable()
export class DbAddAccount implements AddAccount {
  constructor(
    private readonly hasher: BcryptHasher, // ✅ classe
    private readonly addAccountRepository: AccountPostgresRepository, // ✅ classe
  ) {}

  async add(data: AddAccountModel): Promise<PublicAccountModel> {
    const hashedPassword = await this.hasher.hash(data.password);
    const account = await this.addAccountRepository.add({
      ...data,
      password: hashedPassword,
    });
    return { id: account.id, name: account.name, email: account.email };
  }
}
