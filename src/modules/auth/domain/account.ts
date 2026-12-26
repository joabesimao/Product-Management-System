export interface AccountModel {
  name: string;
  email: string;
  password: string;
}

export interface Account extends AccountModel {
  id: number;
}

export type PublicAccount = Omit<Account, 'password'>;
