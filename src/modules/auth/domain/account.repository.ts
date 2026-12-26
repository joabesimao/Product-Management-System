import { Account, AccountModel } from './account';

export abstract class AccountRepository {
  abstract add(account: AccountModel): Promise<Account>;
  abstract loadByEmail(email: string): Promise<Account | null>;
}
