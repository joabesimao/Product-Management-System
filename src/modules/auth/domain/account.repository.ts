import { Account, NewAccount } from './account';

export abstract class AccountRepository {
  abstract add(account: NewAccount): Promise<Account>;
  abstract loadByEmail(email: string): Promise<Account | null>;
}
