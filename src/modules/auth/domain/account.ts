import type { Role } from '../../../shared/constants/role';

export interface AccountModel {
  name: string;
  email: string;
  password: string;
}

export interface NewAccount extends AccountModel {
  role: Role;
}

export interface Account extends NewAccount {
  id: number;
}

export type PublicAccount = Pick<Account, 'id' | 'name' | 'email'>;
